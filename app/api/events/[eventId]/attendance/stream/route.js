import { currentUser } from "@/lib/auth";
import { subscribeAttendance } from "@/lib/attendance-notifications.mjs";
import { findAccessibleAttendanceChange, findAccessibleEvent } from "@/lib/events";
import { isId } from "@/lib/format";

export const runtime = "nodejs";

export async function GET(request, { params }) {
  const { eventId } = await params;
  const user = await currentUser();
  const headers = { "Cache-Control": "private, no-store, no-transform" };
  if (!user) return new Response(null, { status: 401, headers });
  if (!await findAccessibleEvent(eventId, user)) return new Response(null, { status: 404, headers });

  const encoder = new TextEncoder();
  let cleanup;
  const stream = new ReadableStream({
    start(controller) {
      let closed = false;
      let subscription;
      let heartbeat;
      let expiry;
      function close() {
        if (!closed) {
          cleanup();
          controller.close();
        }
      }
      cleanup = () => {
        if (closed) return;
        closed = true;
        clearInterval(heartbeat);
        clearTimeout(expiry);
        subscription?.unsubscribe();
        request.signal.removeEventListener("abort", close);
      };
      function write(message) {
        if (closed) return;
        if (controller.desiredSize < -16) return close();
        controller.enqueue(encoder.encode(message));
      }
      if (request.signal.aborted) return close();

      request.signal.addEventListener("abort", close, { once: true });
      write("retry: 3000\n\n");
      subscription = subscribeAttendance(eventId, (change) => {
        const present = change.kind === "present";
        if (present && (!isId(change.participantId) || typeof change.checkedInAt !== "string" ||
            !Number.isFinite(Date.parse(change.checkedInAt)))) return;
        if (!present && change.kind !== "cancelled") return;

        void findAccessibleAttendanceChange(eventId, user, present ? change.participantId : null,
          present ? change.checkedInAt : null).then((row) => {
          if (!row) return close();
          const data = row.name ? { ...change, name: row.name } : {};
          write(`event: change\ndata: ${JSON.stringify(data)}\n\n`);
        }).catch(close);
      }, close);
      void subscription.ready.then(() => write("event: ready\ndata: {}\n\n"), close);
      heartbeat = setInterval(() => write(": keep-alive\n\n"), 15_000);
      // Reopening the stream regularly rechecks the session and event access.
      expiry = setTimeout(close, 90_000);
    },
    cancel() {
      cleanup?.();
    },
  });

  return new Response(stream, { headers: {
    ...headers,
    "Content-Type": "text/event-stream; charset=utf-8",
    "X-Accel-Buffering": "no",
  } });
}

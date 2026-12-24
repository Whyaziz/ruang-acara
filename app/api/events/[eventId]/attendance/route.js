import { currentUser } from "@/lib/auth";
import { checkIn, validQr } from "@/lib/check-in.mjs";
import { isId } from "@/lib/format";

const reply = (status, kind, message, details) => Response.json(
  { kind, message, ...details },
  { status, headers: { "Cache-Control": "private, no-store" } },
);

export async function POST(request, { params }) {
  const origin = process.env.APP_ORIGIN ? new URL(process.env.APP_ORIGIN).origin : request.nextUrl.origin;
  if (request.headers.get("origin") !== origin) return reply(403, "error", "Asal permintaan tidak diizinkan.");
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json") {
    return reply(415, "error", "Format permintaan tidak didukung.");
  }
  const user = await currentUser();
  if (!user) return reply(401, "error", "Sesi berakhir. Masuk kembali untuk mencatat presensi.");
  const { eventId } = await params;
  if (!isId(eventId)) return reply(404, "error", "Event tidak tersedia.");
  const input = await request.json().catch(() => null);
  const token = typeof input?.token === "string" ? input.token.trim() : "";
  if (!validQr(token)) return reply(400, "error", "Kode QR tidak valid.");
  const result = await checkIn(eventId, user, token);
  if (!result.eligible) return reply(403, "error", "Presensi hanya tersedia untuk event aktif yang dapat Anda akses.");
  if (!result.name) return reply(404, "error", "QR peserta tidak ditemukan pada event ini.");
  return result.recorded
    ? reply(201, "success", `${result.name} tercatat hadir.`, { participant: result.participant })
    : reply(200, "duplicate", `${result.name} sudah tercatat hadir.`);
}

"use client";

import { CheckCircle2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

const timeFormat = new Intl.DateTimeFormat("id-ID", {
  hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta",
});

function AttendanceToast({ notice, onDismiss }) {
  useEffect(() => {
    const timeout = setTimeout(() => onDismiss(notice.id), 6_000);
    return () => clearTimeout(timeout);
  }, [notice.id, onDismiss]);

  return <div className="status-surface flex items-start gap-3 rounded-lg border p-3 shadow-md" data-tone="success">
    <CheckCircle2 aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
    <div className="min-w-0">
      <p className="wrap-anywhere text-sm font-semibold">{notice.name} hadir</p>
      <p className="text-xs">{timeFormat.format(new Date(notice.checkedInAt))} WIB</p>
    </div>
  </div>;
}

export function LiveAttendance({ eventId, showNotifications = true }) {
  const router = useRouter();
  const [notices, setNotices] = useState([]);
  const dismiss = useCallback((id) => {
    setNotices((current) => current.filter((notice) => notice.id !== id));
  }, []);

  useEffect(() => {
    const stream = new EventSource(`/api/events/${eventId}/attendance/stream`);
    let refreshTimer;
    let ready = false;
    function refresh() {
      if (refreshTimer !== undefined) return;
      refreshTimer = setTimeout(() => {
        refreshTimer = undefined;
        router.refresh();
      }, 250);
    }

    stream.addEventListener("ready", () => {
      ready = true;
      refresh();
    });
    stream.addEventListener("error", () => { ready = false; });
    stream.addEventListener("change", ({ data }) => {
      refresh();
      if (!showNotifications) return;
      const change = JSON.parse(data);
      if (change.kind !== "present" || !change.name) return;
      const id = `${change.participantId}-${change.checkedInAt}`;
      setNotices((current) => current.some((notice) => notice.id === id)
        ? current
        : [...current.slice(-2), { ...change, id }]);
    });
    const fallback = setInterval(() => {
      if (!ready && document.visibilityState === "visible") refresh();
    }, 30_000);

    return () => {
      stream.close();
      clearInterval(fallback);
      clearTimeout(refreshTimer);
    };
  }, [eventId, router, showNotifications]);

  if (!showNotifications) return null;
  return <div role="log" aria-label="Notifikasi kehadiran" aria-live="polite" aria-relevant="additions"
    className="pointer-events-none fixed inset-x-3 bottom-4 z-50 grid gap-2 sm:inset-x-auto sm:right-5 sm:w-80">
    {notices.map((notice) => <AttendanceToast key={notice.id} notice={notice} onDismiss={dismiss} />)}
  </div>;
}

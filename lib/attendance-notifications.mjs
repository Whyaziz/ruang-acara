import pg from "pg";

const channel = "ruang_acara_attendance";
const listener = globalThis.ruangAcaraAttendanceListener ??= {
  subscribers: new Set(),
  connection: null,
};

function listen() {
  const client = new pg.Client({
    connectionString: process.env.DATABASE_URL,
    connectionTimeoutMillis: 5_000,
    keepAlive: true,
  });
  const connection = { ready: null };
  listener.connection = connection;

  function disconnect(error) {
    if (listener.connection !== connection) return;
    listener.connection = null;
    if (error) console.error("Koneksi notifikasi presensi terputus.", error.message);
    for (const subscriber of listener.subscribers) subscriber.close();
    void client.end().catch(() => {});
  }

  client.on("error", disconnect);
  client.on("end", disconnect);
  client.on("notification", ({ payload }) => {
    let change;
    try {
      change = JSON.parse(payload);
    } catch {
      return;
    }
    for (const subscriber of listener.subscribers) {
      if (subscriber.eventId === change?.eventId) subscriber.onChange(change);
    }
  });

  connection.ready = client.connect().then(() => client.query(`LISTEN ${channel}`));
  // Closing the streams lets EventSource reopen them and resync the page.
  void connection.ready.catch(disconnect);
  return connection;
}

export function subscribeAttendance(eventId, onChange, close) {
  const subscriber = { eventId, onChange, close };
  listener.subscribers.add(subscriber);
  const connection = listener.connection ?? listen();
  return {
    ready: connection.ready,
    unsubscribe: () => listener.subscribers.delete(subscriber),
  };
}

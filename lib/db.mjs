import pg from "pg";

export function makePool() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL belum diatur.");
  const database = new pg.Pool({
    connectionString: process.env.DATABASE_URL,
    max: 8,
    min: 1,
    connectionTimeoutMillis: 20_000,
    idleTimeoutMillis: 30_000,
  });
  database.on("error", (error) => {
    console.error("Koneksi PostgreSQL yang tidak aktif terputus.", error.message);
  });
  return database;
}

function pool() {
  globalThis.ruangAcaraPool ??= makePool();
  return globalThis.ruangAcaraPool;
}

export function query(sql, values = []) {
  return pool().query(sql, values);
}

export async function withTransaction(callback) {
  const client = await pool().connect();
  try {
    await client.query("begin");
    const result = await callback(client);
    await client.query("commit");
    return result;
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
}

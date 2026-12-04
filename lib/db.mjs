import pg from "pg";

export function makePool() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL belum diatur.");
  return new pg.Pool({
    connectionString: process.env.DATABASE_URL,
    max: 8,
    connectionTimeoutMillis: 5000,
    idleTimeoutMillis: 10000,
  });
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

import { readdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import nextEnv from "@next/env";
import { z } from "zod";
import { makePool } from "../lib/db.mjs";
import { hashPassword } from "../lib/password.mjs";

const projectDir = fileURLToPath(new URL("../", import.meta.url));
nextEnv.loadEnvConfig(projectDir, process.env.NODE_ENV !== "production");

const seed = process.argv.includes("--seed");
const account = seed && z.object({
  SUPER_ADMIN_NAME: z.string().trim().min(2).max(120),
  SUPER_ADMIN_EMAIL: z.email().max(254).transform((email) => email.toLowerCase()),
  SUPER_ADMIN_PASSWORD: z.string().min(12).max(128),
}).safeParse(process.env);

if (seed && !account.success) {
  console.error("Isi nama, email, dan kata sandi Super Admin (12–128 karakter) di .env.local atau .env.");
  process.exit(1);
}

const pool = makePool();
const client = await pool.connect();
try {
  await client.query("begin");
  await client.query("select pg_advisory_xact_lock(89120341)");
  await client.query("create table if not exists schema_migrations (name text primary key)");
  const directory = new URL("../db/", import.meta.url);
  for (const name of (await readdir(directory)).filter((file) => file.endsWith(".sql")).sort()) {
    const applied = await client.query("select 1 from schema_migrations where name = $1", [name]);
    if (applied.rowCount) continue;
    await client.query(await readFile(new URL(name, directory), "utf8"));
    await client.query("insert into schema_migrations (name) values ($1)", [name]);
  }
  if (seed) {
    const { SUPER_ADMIN_NAME: name, SUPER_ADMIN_EMAIL: email, SUPER_ADMIN_PASSWORD: password } = account.data;
    const existing = await client.query("select role,active from accounts where email = $1 and deleted_at is null", [email]);
    if (existing.rowCount && (existing.rows[0].role !== "super_admin" || !existing.rows[0].active)) {
      throw new Error("Email sudah digunakan akun lain.");
    }
    if (!existing.rowCount) {
      await client.query("insert into accounts (name,email,password_hash,role) values ($1,$2,$3,'super_admin')",
        [name, email, await hashPassword(password)]);
    }
  }
  await client.query("commit");
  console.log(seed ? "Super Admin siap." : "Migrasi selesai.");
} catch (error) {
  await client.query("rollback");
  throw error;
} finally {
  client.release();
  await pool.end();
}

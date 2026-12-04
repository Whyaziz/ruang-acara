import { createHash, randomBytes } from "node:crypto";
import { cache } from "react";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { query } from "./db.mjs";

const cookieName = "ruang_acara_session";
const maxAge = 60 * 60 * 12;
export const digest = (token) => createHash("sha256").update(token).digest("hex");

export const currentUser = cache(async () => {
  const token = (await cookies()).get(cookieName)?.value;
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  const { rows } = await query(
    `select u.id, u.name, u.email, u.role from sessions s
     join accounts u on u.id = s.account_id
     where s.token_hash = $1 and s.expires_at > now() and u.active and u.deleted_at is null`,
    [digest(token)],
  );
  return rows[0] ?? null;
});

export async function requireUser() {
  const user = await currentUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireSuperAdmin() {
  const user = await requireUser();
  if (user.role !== "super_admin") notFound();
  return user;
}

export async function createSession(id, verifiedHash) {
  const token = randomBytes(32).toString("hex");
  const result = await query(
    `with eligible as (
      select id from accounts where id=$2 and password_hash=$3 and active and deleted_at is null for share
    ) insert into sessions select $1,id,now() + interval '12 hours' from eligible`, [digest(token), id, verifiedHash]);
  if (!result.rowCount) return false;
  const origin = process.env.APP_ORIGIN ? new URL(process.env.APP_ORIGIN) : null;
  const localHttp = origin?.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(origin.hostname);
  (await cookies()).set(cookieName, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: origin?.protocol === "https:" || (process.env.NODE_ENV === "production" && !localHttp),
    path: "/",
    maxAge,
  });
  return true;
}

export async function deleteSession() {
  const jar = await cookies();
  const token = jar.get(cookieName)?.value;
  if (token) await query("delete from sessions where token_hash = $1", [digest(token)]);
  jar.delete(cookieName);
}

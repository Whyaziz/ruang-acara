import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const derive = promisify(scrypt);
const cost = { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };
const dummy = "00000000000000000000000000000000:" + "00".repeat(64);

export async function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const hash = await derive(password, salt, 64, cost);
  return `${salt}:${hash.toString("hex")}`;
}

export async function verifyPassword(password, stored = dummy) {
  const [salt, expected] = stored.split(":");
  const actual = await derive(password, salt, 64, cost);
  return timingSafeEqual(actual, Buffer.from(expected, "hex"));
}

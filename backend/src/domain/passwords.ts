import { randomBytes, scrypt as scryptCallback, timingSafeEqual, createHash } from "node:crypto";

function derive(password: string, salt: string, options: { N: number; r: number; p: number }): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scryptCallback(password, salt, 64, { ...options, maxmem: 64 * 1024 * 1024 }, (error, result) => {
      if (error) reject(error); else resolve(result as Buffer);
    });
  });
}
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const derived = await derive(password, salt, { N: 32768, r: 8, p: 1 });
  return `scrypt$32768$8$1$${salt}$${derived.toString("hex")}`;
}
export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parts = stored.split("$");
  let salt: string | undefined; let expected: string | undefined; let N = 16384; let r = 8; let p = 1;
  if (parts.length === 3 && parts[0] === "scrypt") {
    [, salt, expected] = parts;
  } else if (parts.length === 6 && parts[0] === "scrypt") {
    N = Number(parts[1]); r = Number(parts[2]); p = Number(parts[3]); salt = parts[4]; expected = parts[5];
    if (N !== 32768 || r !== 8 || p !== 1) return false;
  } else return false;
  if (!salt || !/^[0-9a-f]{32}$/.test(salt) || !expected || !/^[0-9a-f]{128}$/.test(expected)) return false;
  const actual = await derive(password, salt, { N, r, p });
  const original = Buffer.from(expected, "hex");
  return actual.length === original.length && timingSafeEqual(actual, original);
}
export function createSessionToken(): string { return randomBytes(32).toString("base64url"); }
export function hashSessionToken(token: string): string { return createHash("sha256").update(token).digest("hex"); }

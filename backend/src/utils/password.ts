import { argon2, randomBytes, timingSafeEqual } from "node:crypto";

// Argon2id with OWASP's recommended costs. Hashes use the standard PHC format, which
// records the costs, so they can be raised later without breaking existing passwords.
const COST = { memory: 19_456, passes: 2, parallelism: 1 };
const PHC = /^\$argon2id\$v=19\$m=(\d+),t=(\d+),p=(\d+)\$([^$]+)\$([^$]+)$/;

const derive = (password: string, nonce: Buffer, tagLength: number, cost: typeof COST) =>
  new Promise<Buffer>((resolve, reject) => {
    argon2("argon2id", { message: password, nonce, tagLength, ...cost }, (error, key) => (error ? reject(error) : resolve(key)));
  });

const encode = (bytes: Buffer) => bytes.toString("base64").replace(/=+$/, "");

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const key = await derive(password, salt, 32, COST);
  return `$argon2id$v=19$m=${COST.memory},t=${COST.passes},p=${COST.parallelism}$${encode(salt)}$${encode(key)}`;
}

export async function verifyPassword(hash: string, password: string) {
  const [, memory, passes, parallelism, salt, key] = PHC.exec(hash) ?? [];
  if (!salt || !key) throw new Error("Unrecognized password hash.");
  const expected = Buffer.from(key, "base64");
  const cost = { memory: Number(memory), passes: Number(passes), parallelism: Number(parallelism) };
  return timingSafeEqual(expected, await derive(password, Buffer.from(salt, "base64"), expected.length, cost));
}

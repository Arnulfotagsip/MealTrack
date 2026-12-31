import { createHash, randomBytes } from "node:crypto";
import { prisma } from "../config/prisma.js";
import { SESSION_DAYS } from "../utils/cookies.js";

const LIFETIME_MS = SESSION_DAYS * 86_400_000;
const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");
const expiry = () => new Date(Date.now() + LIFETIME_MS);

export type SessionUser = { id: string; name: string; email: string; hasPassword: boolean; hasGoogle: boolean };

export function toSessionUser(user: { id: string; name: string; email: string; passwordHash: string | null; googleId: string | null }): SessionUser {
  return { id: user.id, name: user.name, email: user.email, hasPassword: user.passwordHash !== null, hasGoogle: user.googleId !== null };
}

export async function createSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  await prisma.session.deleteMany({ where: { expiresAt: { lt: new Date() } } });
  await prisma.session.create({ data: { userId, tokenHash: hashToken(token), expiresAt: expiry() } });
  return token;
}

export async function findSession(token: string) {
  const session = await prisma.session.findUnique({ where: { tokenHash: hashToken(token) }, include: { user: true } });
  if (!session || session.expiresAt <= new Date()) return null;
  // Regular use keeps people signed in; the session is extended once it is half spent.
  const renewed = session.expiresAt.getTime() - Date.now() < LIFETIME_MS / 2;
  if (renewed) await prisma.session.updateMany({ where: { id: session.id }, data: { expiresAt: expiry() } });
  return { user: toSessionUser(session.user), renewed };
}

export const deleteSession = (token: string) => prisma.session.deleteMany({ where: { tokenHash: hashToken(token) } });

export const deleteOtherSessions = (userId: string, keepToken: string) =>
  prisma.session.deleteMany({ where: { userId, tokenHash: { not: hashToken(keepToken) } } });

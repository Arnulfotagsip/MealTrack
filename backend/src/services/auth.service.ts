import { prisma } from "../config/prisma.js";
import { HttpError } from "../utils/http-error.js";
import { hashPassword, verifyPassword } from "../utils/password.js";
import { toSessionUser } from "./session.service.js";
import type { GoogleProfile } from "./google.service.js";

const DEFAULT_CATEGORIES = ["Breakfast", "Lunch", "Dinner", "Snacks"];

const defaultCategories = { create: DEFAULT_CATEGORIES.map((name, sortOrder) => ({ name, sortOrder, isDefault: true })) };

// Checked when an email is unknown, so response time does not reveal which emails exist.
const decoyHash = hashPassword("mealtrack-decoy-password");

export async function register(input: { name: string; email: string; password: string }) {
  if (await prisma.user.findUnique({ where: { email: input.email } })) {
    throw new HttpError(409, "An account with this email already exists.", { email: "This email is already registered. Sign in instead." });
  }
  const user = await prisma.user.create({
    data: { name: input.name, email: input.email, passwordHash: await hashPassword(input.password), mealCategories: defaultCategories },
  });
  return toSessionUser(user);
}

export async function login(input: { email: string; password: string }) {
  const user = await prisma.user.findUnique({ where: { email: input.email } });
  const matches = await verifyPassword(user?.passwordHash ?? (await decoyHash), input.password);
  if (!user?.passwordHash || !matches) throw new HttpError(401, "Incorrect email or password.");
  return toSessionUser(user);
}

export type GoogleResult = { userId: string } | { problem: "google_email_exists" | "google_in_use" };

/** Signs in or signs up. When linkTo is set, connects Google to that signed-in account instead. */
export async function continueWithGoogle(profile: GoogleProfile, linkTo?: string): Promise<GoogleResult> {
  const owner = await prisma.user.findUnique({ where: { googleId: profile.googleId } });
  if (linkTo) {
    if (owner && owner.id !== linkTo) return { problem: "google_in_use" };
    await prisma.user.update({ where: { id: linkTo }, data: { googleId: profile.googleId } });
    return { userId: linkTo };
  }
  if (owner) return { userId: owner.id };
  // Emails are not verified at sign-up, so joining accounts automatically would let someone
  // pre-register another person's address. The owner connects Google from Settings instead.
  if (await prisma.user.findUnique({ where: { email: profile.email } })) return { problem: "google_email_exists" };
  const user = await prisma.user.create({
    data: { name: profile.name, email: profile.email, googleId: profile.googleId, mealCategories: defaultCategories },
  });
  return { userId: user.id };
}

export async function updateProfile(userId: string, name: string) {
  return toSessionUser(await prisma.user.update({ where: { id: userId }, data: { name } }));
}

export async function changePassword(userId: string, input: { currentPassword?: string; newPassword: string }) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  if (user.passwordHash && !(await verifyPassword(user.passwordHash, input.currentPassword ?? ""))) {
    throw new HttpError(400, "Your current password is incorrect.", { currentPassword: "This password is incorrect." });
  }
  await prisma.user.update({ where: { id: userId }, data: { passwordHash: await hashPassword(input.newPassword) } });
}

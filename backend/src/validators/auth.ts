import { z } from "zod";
import { text } from "./common.js";

const email = z.string("Email is required.").trim().toLowerCase().pipe(z.email("Enter a valid email address.").max(254));
const newPassword = z.string("Password is required.").min(8, "Use at least 8 characters.").max(128, "Use 128 characters or fewer.");

export const registerBody = z.object({ name: text(100, "Name"), email, password: newPassword });
export const loginBody = z.object({ email, password: z.string("Password is required.").min(1, "Password is required.").max(128) });
export const profileBody = z.object({ name: text(100, "Name") });
export const passwordBody = z.object({ currentPassword: z.string().max(128).optional(), newPassword });

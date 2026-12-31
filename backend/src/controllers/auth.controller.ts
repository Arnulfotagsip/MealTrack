import type { RequestHandler } from "express";
import { z } from "zod";
import { env } from "../config/env.js";
import { currentUser } from "../middleware/auth.js";
import * as auth from "../services/auth.service.js";
import { finishGoogleSignIn, startGoogleSignIn } from "../services/google.service.js";
import * as sessions from "../services/session.service.js";
import { baseCookie, clearSessionCookie, SESSION_COOKIE, setSessionCookie } from "../utils/cookies.js";
import { loginBody, passwordBody, profileBody, registerBody } from "../validators/auth.js";

const GOOGLE_COOKIE = "mealtrack_google";
const googleCookie = { ...baseCookie, path: "/api/auth/google" };
const attemptSchema = z.object({ state: z.string(), nonce: z.string(), verifier: z.string(), link: z.boolean() });

export const register: RequestHandler = async (req, res) => {
  const user = await auth.register(registerBody.parse(req.body));
  setSessionCookie(res, await sessions.createSession(user.id));
  res.status(201).json(user);
};

export const login: RequestHandler = async (req, res) => {
  const user = await auth.login(loginBody.parse(req.body));
  setSessionCookie(res, await sessions.createSession(user.id));
  res.json(user);
};

export const logout: RequestHandler = async (req, res) => {
  const token: unknown = req.cookies[SESSION_COOKIE];
  if (typeof token === "string") await sessions.deleteSession(token);
  clearSessionCookie(res);
  res.status(204).end();
};

export const me: RequestHandler = (req, res) => {
  res.json(currentUser(req));
};

export const updateProfile: RequestHandler = async (req, res) => {
  res.json(await auth.updateProfile(currentUser(req).id, profileBody.parse(req.body).name));
};

export const changePassword: RequestHandler = async (req, res) => {
  const { id } = currentUser(req);
  await auth.changePassword(id, passwordBody.parse(req.body));
  await sessions.deleteOtherSessions(id, req.cookies[SESSION_COOKIE]);
  res.status(204).end();
};

export const startGoogle: RequestHandler = (req, res) => {
  const link = req.query.link === "1";
  if (!env.google) return res.redirect(`${env.appUrl}${link ? "/settings" : "/login"}?error=google_not_configured`);
  const { attempt, url } = startGoogleSignIn(env.google.clientId, link);
  res.cookie(GOOGLE_COOKIE, JSON.stringify(attempt), { ...googleCookie, maxAge: 10 * 60_000 });
  res.redirect(url);
};

function readAttempt(cookie: unknown) {
  try {
    return attemptSchema.parse(JSON.parse(String(cookie)));
  } catch {
    return null;
  }
}

export const finishGoogle: RequestHandler = async (req, res) => {
  const attempt = readAttempt(req.cookies[GOOGLE_COOKIE]);
  res.clearCookie(GOOGLE_COOKIE, googleCookie);
  const page = attempt?.link ? "/settings" : "/login";
  const fail = (error: string) => res.redirect(`${env.appUrl}${page}?error=${error}`);

  if (req.query.error === "access_denied") return fail("google_cancelled");
  const { code, state } = req.query;
  if (!env.google || !attempt || typeof code !== "string" || state !== attempt.state) return fail("google_failed");

  try {
    const token: unknown = req.cookies[SESSION_COOKIE];
    const session = attempt.link && typeof token === "string" ? await sessions.findSession(token) : null;
    if (attempt.link && !session) return fail("google_failed");

    const result = await auth.continueWithGoogle(await finishGoogleSignIn(env.google, code, attempt), session?.user.id);
    if ("problem" in result) return fail(result.problem);
    if (attempt.link) return res.redirect(`${env.appUrl}/settings?google=connected`);
    setSessionCookie(res, await sessions.createSession(result.userId));
    res.redirect(`${env.appUrl}/dashboard`);
  } catch (error) {
    console.error("Google sign-in failed:", error instanceof Error ? error.message : error);
    fail("google_failed");
  }
};

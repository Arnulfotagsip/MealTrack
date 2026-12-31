import type { CookieOptions, Response } from "express";
import { env } from "../config/env.js";

export const SESSION_COOKIE = "mealtrack_session";
export const SESSION_DAYS = 30;

export const baseCookie: CookieOptions = { httpOnly: true, sameSite: "lax", secure: env.isProduction, path: "/" };

export const setSessionCookie = (res: Response, token: string) =>
  res.cookie(SESSION_COOKIE, token, { ...baseCookie, maxAge: SESSION_DAYS * 86_400_000 });
export const clearSessionCookie = (res: Response) => res.clearCookie(SESSION_COOKIE, baseCookie);

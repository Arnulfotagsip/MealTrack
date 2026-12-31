import type { Request, RequestHandler } from "express";
import * as sessions from "../services/session.service.js";
import { HttpError } from "../utils/http-error.js";
import { setSessionCookie, SESSION_COOKIE } from "../utils/cookies.js";

export type SessionUser = sessions.SessionUser;

declare global {
  namespace Express {
    interface Request {
      user?: SessionUser;
    }
  }
}

export const requireAuth: RequestHandler = async (req, res, next) => {
  const token: unknown = req.cookies[SESSION_COOKIE];
  const session = typeof token === "string" ? await sessions.findSession(token) : null;
  if (!session) throw new HttpError(401, "Please sign in to continue.");
  if (session.renewed) setSessionCookie(res, token as string);
  req.user = session.user;
  next();
};

export function currentUser(req: Request): SessionUser {
  if (!req.user) throw new HttpError(401, "Please sign in to continue.");
  return req.user;
}

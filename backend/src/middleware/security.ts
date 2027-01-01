import type { RequestHandler } from "express";
import { ipKeyGenerator, rateLimit, type Options } from "express-rate-limit";
import { env } from "../config/env.js";
import { HttpError } from "../utils/http-error.js";

/**
 * Blocks form posts and scripts on other sites from acting as a signed-in user.
 * X-Forwarded-Host is set by the Next.js proxy; other sites cannot send it without a
 * CORS preflight, which this API never approves.
 */
export const sameOriginOnly: RequestHandler = (req, _res, next) => {
  const { origin } = req.headers;
  if (["GET", "HEAD", "OPTIONS"].includes(req.method) || !origin) return next();
  const host = req.get("x-forwarded-host") ?? req.get("host");
  if (origin === env.appUrl || (URL.canParse(origin) && new URL(origin).host === host)) return next();
  throw new HttpError(403, "This request came from another site and was blocked.");
};

const limiter = (limit: number, message: string, options: Partial<Options> = {}) =>
  rateLimit({
    windowMs: 15 * 60_000,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    handler: () => {
      throw new HttpError(429, message);
    },
    ...options,
  });

const TOO_MANY_FAILURES = "Too many failed attempts. Try again in 15 minutes.";
/** Counts failures per account: when hosted, many visitors reach this API from the same proxy address. */
const accountLimiter = limiter(15, TOO_MANY_FAILURES, {
  skipSuccessfulRequests: true,
  keyGenerator: (req) => {
    const account = req.user?.id ?? String(req.body?.email ?? "").trim().toLowerCase().slice(0, 254);
    return `${ipKeyGenerator(req.ip ?? "")}|${account}`;
  },
});
/** Slows down guessing across many accounts from one address. */
const addressLimiter = limiter(200, TOO_MANY_FAILURES, { skipSuccessfulRequests: true });
export const loginLimiter = [addressLimiter, accountLimiter];
export const registerLimiter = limiter(30, "Too many sign-ups from this network. Try again in 15 minutes.");

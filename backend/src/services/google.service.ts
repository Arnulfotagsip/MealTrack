import { createHash, randomBytes } from "node:crypto";
import { z } from "zod";
import { env } from "../config/env.js";

export type GoogleProfile = { googleId: string; email: string; name: string };
export type GoogleAttempt = { state: string; nonce: string; verifier: string; link: boolean };

const random = () => randomBytes(32).toString("base64url");
const redirectUri = `${env.appUrl}/api/auth/google/callback`;

export function startGoogleSignIn(clientId: string, link: boolean) {
  const attempt: GoogleAttempt = { state: random(), nonce: random(), verifier: random(), link };
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.search = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "openid email profile",
    state: attempt.state,
    nonce: attempt.nonce,
    code_challenge: createHash("sha256").update(attempt.verifier).digest("base64url"),
    code_challenge_method: "S256",
    prompt: "select_account",
  }).toString();
  return { attempt, url: url.href };
}

const claimsSchema = z.object({
  iss: z.enum(["https://accounts.google.com", "accounts.google.com"]),
  aud: z.string(),
  sub: z.string().min(1).max(255),
  exp: z.number(),
  nonce: z.string(),
  email: z.email().max(254),
  email_verified: z.literal(true),
  name: z.string().optional(),
});

/** Checks the ID token's claims. Its signature is not needed: it comes straight from Google over TLS. */
export function readIdToken(idToken: string, clientId: string, nonce: string): GoogleProfile {
  const claims = claimsSchema.parse(JSON.parse(Buffer.from(idToken.split(".")[1] ?? "", "base64url").toString("utf8")));
  if (claims.aud !== clientId || claims.nonce !== nonce || claims.exp * 1000 <= Date.now()) {
    throw new Error("Google returned an ID token that is not valid for this sign-in.");
  }
  const email = claims.email.trim().toLowerCase();
  return { googleId: claims.sub, email, name: (claims.name?.trim() || email.split("@")[0]!).slice(0, 100) };
}

export async function finishGoogleSignIn(google: { clientId: string; clientSecret: string }, code: string, attempt: GoogleAttempt) {
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    signal: AbortSignal.timeout(15_000),
    body: new URLSearchParams({
      code,
      client_id: google.clientId,
      client_secret: google.clientSecret,
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
      code_verifier: attempt.verifier,
    }),
  });
  const body = (await response.json()) as { id_token?: string; error?: string };
  if (!response.ok || !body.id_token) throw new Error(`Google token exchange failed: ${body.error ?? response.status}`);
  return readIdToken(body.id_token, google.clientId, attempt.nonce);
}

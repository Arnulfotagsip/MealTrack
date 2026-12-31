import { fileURLToPath } from "node:url";

// Hosting platforms set real environment variables, so a missing file is fine.
try {
  process.loadEnvFile(fileURLToPath(new URL("../../.env", import.meta.url)));
} catch (error) {
  if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
}

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error("DATABASE_URL is not set. Add it to backend/.env.");
}

const { GOOGLE_CLIENT_ID: clientId, GOOGLE_CLIENT_SECRET: clientSecret } = process.env;

export const env = {
  databaseUrl,
  port: Number(process.env.PORT ?? 4000),
  isProduction: process.env.NODE_ENV === "production",
  /** Public address of the frontend, where people are sent after signing in with Google. */
  appUrl: (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, ""),
  google: clientId && clientSecret ? { clientId, clientSecret } : null,
};

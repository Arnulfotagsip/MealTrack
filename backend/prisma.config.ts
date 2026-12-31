import { defineConfig } from "prisma/config";
import { env } from "./src/config/env.js";

// Migrations take a session-level lock, which Neon's pooled endpoint does not support.
const url = new URL(process.env.DIRECT_URL ?? env.databaseUrl.replace("-pooler.", "."));

// On networks with broken IPv6, Prisma tries each IPv6 address (about 21s each) before
// IPv4, so its default 5s limit fails. Working networks still connect immediately.
if (!url.searchParams.has("connect_timeout")) url.searchParams.set("connect_timeout", "90");

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: { url: url.href },
});

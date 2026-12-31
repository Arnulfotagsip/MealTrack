import { setDefaultResultOrder } from "node:dns";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client.js";
import { env } from "./env.js";

// Avoids waiting on IPv6 addresses when the network advertises them but cannot reach them.
setDefaultResultOrder("ipv4first");

const adapter = new PrismaPg({
  connectionString: env.databaseUrl,
  connectionTimeoutMillis: 20_000,
  // Opening a connection to a remote database is slow, so keep them between requests.
  idleTimeoutMillis: 5 * 60_000,
  keepAlive: true,
});

export const prisma = new PrismaClient({ adapter });

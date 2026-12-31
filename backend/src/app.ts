import cookieParser from "cookie-parser";
import express from "express";
import helmet from "helmet";
import { prisma } from "./config/prisma.js";
import { errorHandler, unknownRoute } from "./middleware/error.js";
import { sameOriginOnly } from "./middleware/security.js";
import { apiRoutes } from "./routes/index.js";

export const app = express();

// Requests arrive through the Next.js proxy, which passes on the real client address.
app.set("trust proxy", "loopback, linklocal, uniquelocal");
app.use(helmet());
app.use("/api", (_req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});
app.use(sameOriginOnly);
app.use(express.json({ limit: "200kb" }));
app.use(cookieParser());

app.get("/api/health", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: "ok", database: "connected" });
  } catch (error) {
    console.error("Database health check failed:", error);
    res.status(503).json({ status: "error", database: "unavailable" });
  }
});
app.use("/api", apiRoutes);
app.use(unknownRoute);
app.use(errorHandler);

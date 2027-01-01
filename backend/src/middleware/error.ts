import type { ErrorRequestHandler, RequestHandler } from "express";
import { ZodError } from "zod";
import { Prisma } from "../generated/prisma/client.js";
import { HttpError } from "../utils/http-error.js";

export const unknownRoute: RequestHandler = () => {
  throw new HttpError(404, "Not found.");
};

const CONNECTION_CODES = new Set(["P1001", "P1002", "P1008", "P1017", "P2024", "P2028", "ECONNREFUSED", "ECONNRESET", "ETIMEDOUT", "ENOTFOUND", "EAI_AGAIN"]);

function isConnectionError(error: unknown) {
  const { code, message } = error as { code?: string; message?: string };
  return CONNECTION_CODES.has(code ?? "") || /connection terminated|timeout exceeded when trying to connect/i.test(message ?? "");
}

function toHttpError(error: unknown): HttpError | null {
  if (error instanceof HttpError) return error;
  if (error instanceof ZodError) {
    const fields: Record<string, string> = {};
    for (const issue of error.issues) fields[issue.path.join(".")] ??= issue.message;
    return new HttpError(400, error.issues[0]?.message ?? "Invalid input.", fields);
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") return new HttpError(409, "That already exists.");
    if (error.code === "P2025") return new HttpError(404, "Record not found.");
  }
  // Errors raised by Express itself, such as malformed JSON.
  const { status, expose, message } = error as { status?: number; expose?: boolean; message?: string };
  if (status && status < 500 && expose) return new HttpError(status, message ?? "Bad request.");
  return null;
}

export const errorHandler: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) return next(error);
  const known = toHttpError(error);
  if (known) return void res.status(known.status).json({ error: { message: known.message, fields: known.fields } });
  console.error(error);
  if (isConnectionError(error)) {
    return void res.status(503).json({ error: { message: "The database isn't responding. Check your internet connection and try again." } });
  }
  res.status(500).json({ error: { message: "Something went wrong. Please try again." } });
};

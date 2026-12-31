import { z } from "zod";
import { daysBetween } from "../utils/dates.js";

export const isoDate = z.iso.date("Enter a valid date.").refine((d) => d >= "1900-01-01" && d <= "2200-12-31", "Enter a valid date.");
export const isoMonth = z.string().regex(/^(19|20|21)\d{2}-(0[1-9]|1[0-2])$/, "Enter a valid month.");
export const idParams = z.object({ id: z.uuid("Invalid ID.") });

export const text = (max: number, label: string) =>
  z.string(`${label} is required.`).trim().min(1, `${label} is required.`).max(max, `${label} must be ${max} characters or fewer.`);

export const optionalText = (max: number) =>
  z.string().trim().max(max, `Must be ${max} characters or fewer.`).nullish().transform((v) => v || null);

export const amount = (label: string, max = 99_999) =>
  z.number(`${label} must be a number.`).min(0, `${label} cannot be negative.`).max(max, `${label} is too large.`)
    .transform((v) => Math.round(v * 100) / 100);

export const positive = (label: string, max: number) =>
  z.number(`${label} must be a number.`).min(0.01, `${label} must be more than 0.`).max(max, `${label} is too large.`)
    .transform((v) => Math.round(v * 100) / 100);

export const MAX_RANGE_DAYS = 1100;

export const dateRange = z
  .object({ from: isoDate, to: isoDate })
  .refine((r) => r.from <= r.to, { path: ["to"], message: "The end date must be on or after the start date." })
  .refine((r) => daysBetween(r.from, r.to) <= MAX_RANGE_DAYS, { path: ["to"], message: "Choose a range of 3 years or less." });

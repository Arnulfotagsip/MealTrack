import { z } from "zod";
import { amount, isoDate, isoMonth, optionalText, positive } from "./common.js";

export const goalBody = z.object({
  dailyCalories: positive("Calories", 20_000),
  dailyProtein: amount("Protein", 2_000),
  dailyCarbohydrates: amount("Carbohydrates", 3_000),
  dailyFat: amount("Fat", 1_000),
});
export const weightBody = z.object({
  weight: z.number("Weight must be a number.").min(10, "Enter a weight of at least 10 kg.").max(500, "Enter a weight of 500 kg or less.")
    .transform((v) => Math.round(v * 100) / 100),
  recordedAt: isoDate,
  notes: optionalText(500),
});
export const dateQuery = z.object({ date: isoDate });
export const monthQuery = z.object({ month: isoMonth });
export type GoalInput = z.infer<typeof goalBody>;
export type WeightInput = z.infer<typeof weightBody>;

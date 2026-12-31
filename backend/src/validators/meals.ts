import { z } from "zod";
import { daysBetween, monthRange } from "../utils/dates.js";
import { amount, isoDate, isoMonth, optionalText, positive, text } from "./common.js";

const nutrition = {
  foodName: text(120, "Food name"),
  servingSize: text(60, "Serving size"),
  calories: amount("Calories"),
  protein: amount("Protein").default(0),
  carbohydrates: amount("Carbohydrates").default(0),
  fat: amount("Fat").default(0),
};

export const foodBody = z.object(nutrition);
export const foodItemBody = z.object({
  ...nutrition,
  quantity: positive("Quantity", 9_999),
  saveToLibrary: z.boolean().default(false),
});
export const mealBody = z.object({
  title: optionalText(120),
  mealCategoryId: z.uuid("Choose a category."),
  mealDate: isoDate,
  notes: optionalText(1000),
  foodItems: z.array(foodItemBody).min(1, "Add at least one food.").max(50, "A meal can have up to 50 foods."),
});
export const duplicateBody = z.object({ mealDate: isoDate, mealCategoryId: z.uuid().optional() });
export const categoryBody = z.object({ name: text(50, "Category name") });
export const foodQuery = z.object({ search: z.string().trim().max(120).optional() });

/** One of: date, month, or from + to. */
export const mealsQuery = z
  .object({ date: isoDate.optional(), month: isoMonth.optional(), from: isoDate.optional(), to: isoDate.optional() })
  .transform((q, ctx) => {
    if (q.date) return { from: q.date, to: q.date };
    if (q.month) return monthRange(q.month);
    if (q.from && q.to && q.from <= q.to && daysBetween(q.from, q.to) <= 100) return { from: q.from, to: q.to };
    ctx.addIssue({ code: "custom", message: "Provide date, month, or a from/to range of up to 100 days." });
    return z.NEVER;
  });

export const historyQuery = z.object({
  from: isoDate.optional(),
  to: isoDate.optional(),
  categoryId: z.uuid().optional(),
  search: z.string().trim().max(120).optional(),
  page: z.coerce.number().int().min(1).max(100_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(31).default(10),
});
export type MealInput = z.infer<typeof mealBody>;
export type FoodInput = z.infer<typeof foodBody>;
export type FoodItemInput = z.infer<typeof foodItemBody>;
export type HistoryFilter = z.infer<typeof historyQuery>;

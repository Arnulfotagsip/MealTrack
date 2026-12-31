import { z } from "zod";

/** Inputs hold text; the schema turns it into a number when the form is submitted. */
const number = (label: string, { min = 0, max, optional }: { min?: number; max: number; optional?: boolean }) =>
  z.string().trim().transform((value, ctx) => {
    if (!value && optional) return 0;
    const parsed = Number(value);
    const problem =
      !value ? `Enter ${label}`
      : !Number.isFinite(parsed) ? "Enter a number"
      : parsed < min ? (min === 0 ? "Can't be negative" : `Must be at least ${min}`)
      : parsed > max ? `Must be ${max.toLocaleString("en-US")} or less`
      : null;
    if (problem) {
      ctx.addIssue({ code: "custom", message: problem });
      return z.NEVER;
    }
    return parsed;
  });

const required = (message: string, max: number) => z.string().trim().min(1, message).max(max, `Use ${max} characters or fewer`);
const date = z.iso.date("Choose a date");

const nutrition = {
  foodName: required("Enter a food name", 120),
  servingSize: required("Enter a serving size", 60),
  calories: number("calories", { max: 99_999 }),
  protein: number("protein", { max: 99_999, optional: true }),
  carbohydrates: number("carbs", { max: 99_999, optional: true }),
  fat: number("fat", { max: 99_999, optional: true }),
};

export const foodSchema = z.object(nutrition);
export const mealSchema = z.object({
  title: z.string().trim().max(120, "Use 120 characters or fewer"),
  mealCategoryId: z.string().min(1, "Choose a category"),
  mealDate: date,
  notes: z.string().trim().max(1000, "Use 1,000 characters or fewer"),
  foodItems: z
    .array(z.object({ ...nutrition, quantity: number("a quantity", { min: 0.01, max: 9_999 }), saveToLibrary: z.boolean() }))
    .min(1, "Add at least one food")
    .max(50, "A meal can have up to 50 foods"),
});
export const categorySchema = z.object({ name: required("Enter a name", 50) });
export const goalSchema = z.object({
  dailyCalories: number("a calorie goal", { min: 1, max: 20_000 }),
  dailyProtein: number("a protein goal", { max: 2_000 }),
  dailyCarbohydrates: number("a carb goal", { max: 3_000 }),
  dailyFat: number("a fat goal", { max: 1_000 }),
});
export const weightSchema = z.object({
  weight: number("your weight", { min: 10, max: 500 }),
  recordedAt: date,
  notes: z.string().trim().max(500, "Use 500 characters or fewer"),
});

const email = z.string().trim().pipe(z.email("Enter a valid email address"));
const newPassword = z.string().min(8, "Use at least 8 characters").max(128, "Use 128 characters or fewer");
export const loginSchema = z.object({ email, password: z.string().min(1, "Enter your password") });
export const registerSchema = z.object({ name: required("Enter your name", 100), email, password: newPassword });
export const profileSchema = z.object({ name: required("Enter your name", 100) });
export const passwordSchema = z
  .object({ currentPassword: z.string(), newPassword, confirmPassword: z.string() })
  .refine((v) => v.newPassword === v.confirmPassword, { path: ["confirmPassword"], message: "Passwords don't match" });

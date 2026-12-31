import { prisma } from "../config/prisma.js";
import type { NutritionGoal } from "../generated/prisma/client.js";
import { HttpError } from "../utils/http-error.js";
import type { GoalInput } from "../validators/tracking.js";

const toGoal = (goal: NutritionGoal) => ({
  dailyCalories: goal.dailyCalories.toNumber(),
  dailyProtein: goal.dailyProtein.toNumber(),
  dailyCarbohydrates: goal.dailyCarbohydrates.toNumber(),
  dailyFat: goal.dailyFat.toNumber(),
  updatedAt: goal.updatedAt.toISOString(),
});

export async function getGoal(userId: string) {
  const goal = await prisma.nutritionGoal.findUnique({ where: { userId } });
  return goal && toGoal(goal);
}

export async function createGoal(userId: string, input: GoalInput) {
  if (await getGoal(userId)) throw new HttpError(409, "You already have goals. Update them instead.");
  return toGoal(await prisma.nutritionGoal.create({ data: { ...input, userId } }));
}

export async function saveGoal(userId: string, input: GoalInput) {
  return toGoal(await prisma.nutritionGoal.upsert({ where: { userId }, create: { ...input, userId }, update: input }));
}

import { prisma } from "../config/prisma.js";
import { Prisma, type PersonalFood } from "../generated/prisma/client.js";
import { HttpError, notFound } from "../utils/http-error.js";
import type { FoodInput } from "../validators/meals.js";

export const toFood = (food: PersonalFood) => ({
  id: food.id,
  foodName: food.foodName,
  servingSize: food.servingSize,
  calories: food.calories.toNumber(),
  protein: food.protein.toNumber(),
  carbohydrates: food.carbohydrates.toNumber(),
  fat: food.fat.toNumber(),
});

function duplicateFood(error: unknown): never {
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
    const message = "This food is already saved with that serving size.";
    throw new HttpError(409, message, { foodName: message });
  }
  throw error;
}

export async function listFoods(userId: string, search?: string) {
  const foods = await prisma.personalFood.findMany({
    where: { userId, ...(search && { foodName: { contains: search, mode: "insensitive" } }) },
    orderBy: [{ foodName: "asc" }, { servingSize: "asc" }],
  });
  return foods.map(toFood);
}

export async function createFood(userId: string, input: FoodInput) {
  return toFood(await prisma.personalFood.create({ data: { ...input, userId } }).catch(duplicateFood));
}

export async function updateFood(userId: string, id: string, input: FoodInput) {
  if (!(await prisma.personalFood.count({ where: { id, userId } }))) throw notFound("Food");
  return toFood(await prisma.personalFood.update({ where: { id, userId }, data: input }).catch(duplicateFood));
}

export async function deleteFood(userId: string, id: string) {
  const { count } = await prisma.personalFood.deleteMany({ where: { id, userId } });
  if (!count) throw notFound("Food");
}

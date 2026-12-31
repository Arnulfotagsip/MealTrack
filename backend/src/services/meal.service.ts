import { prisma } from "../config/prisma.js";
import type { Prisma } from "../generated/prisma/client.js";
import { toDate, toISO } from "../utils/dates.js";
import { HttpError, notFound } from "../utils/http-error.js";
import { sumPortions } from "../utils/nutrition.js";
import type { FoodItemInput, HistoryFilter, MealInput } from "../validators/meals.js";
import { dailyTotals } from "./nutrition.service.js";

type Tx = Prisma.TransactionClient;

const include = {
  mealCategory: { select: { id: true, name: true, isDefault: true, sortOrder: true } },
  foodItems: { orderBy: [{ position: "asc" }, { createdAt: "asc" }] },
} satisfies Prisma.MealInclude;

type MealRow = Prisma.MealGetPayload<{ include: typeof include }>;

function toMeal(meal: MealRow) {
  return {
    id: meal.id,
    title: meal.title,
    mealDate: toISO(meal.mealDate),
    notes: meal.notes,
    category: { id: meal.mealCategory.id, name: meal.mealCategory.name, isDefault: meal.mealCategory.isDefault },
    foodItems: meal.foodItems.map((item) => ({
      id: item.id,
      foodName: item.foodName,
      servingSize: item.servingSize,
      quantity: item.quantity.toNumber(),
      calories: item.calories.toNumber(),
      protein: item.protein.toNumber(),
      carbohydrates: item.carbohydrates.toNumber(),
      fat: item.fat.toNumber(),
      totals: sumPortions([item]),
    })),
    totals: sumPortions(meal.foodItems),
  };
}

const byCategory = (a: MealRow, b: MealRow) =>
  b.mealDate.getTime() - a.mealDate.getTime() ||
  a.mealCategory.sortOrder - b.mealCategory.sortOrder ||
  a.createdAt.getTime() - b.createdAt.getTime();

async function requireCategory(tx: Tx, userId: string, id: string) {
  if (!(await tx.mealCategory.count({ where: { id, userId } }))) {
    throw new HttpError(400, "Choose one of your categories.", { mealCategoryId: "Choose one of your categories." });
  }
}

const toItemData = ({ saveToLibrary: _, ...item }: FoodItemInput, position: number) => ({ ...item, position });

/** Foods already in the library (same name and serving) are left as they are. */
async function saveToLibrary(tx: Tx, userId: string, items: FoodItemInput[]) {
  const data = items
    .filter((item) => item.saveToLibrary)
    .map(({ saveToLibrary: _, quantity: __, ...food }) => ({ ...food, userId }));
  if (data.length) await tx.personalFood.createMany({ data, skipDuplicates: true });
}

export async function listMeals(userId: string, range: { from: string; to: string }) {
  const meals = await prisma.meal.findMany({
    where: { userId, mealDate: { gte: toDate(range.from), lte: toDate(range.to) } },
    include,
  });
  return meals.sort(byCategory).map(toMeal);
}

export async function getMeal(userId: string, id: string) {
  const meal = await prisma.meal.findFirst({ where: { id, userId }, include });
  if (!meal) throw notFound("Meal");
  return toMeal(meal);
}

/** Pages by day, so a day's meals are never split and its totals always cover the full day. */
export async function getHistory(userId: string, filter: HistoryFilter) {
  const where: Prisma.MealWhereInput = {
    userId,
    mealDate: { ...(filter.from && { gte: toDate(filter.from) }), ...(filter.to && { lte: toDate(filter.to) }) },
    ...(filter.categoryId && { mealCategoryId: filter.categoryId }),
    ...(filter.search && {
      OR: [
        { title: { contains: filter.search, mode: "insensitive" } },
        { foodItems: { some: { foodName: { contains: filter.search, mode: "insensitive" } } } },
      ],
    }),
  };
  const dates = await prisma.meal.groupBy({ by: ["mealDate"], where, orderBy: { mealDate: "desc" }, _count: true });
  const start = (filter.page - 1) * filter.pageSize;
  const pageDates = dates.slice(start, start + filter.pageSize).map((d) => d.mealDate);
  const result = {
    page: filter.page,
    pageCount: Math.max(1, Math.ceil(dates.length / filter.pageSize)),
    dayCount: dates.length,
    mealCount: dates.reduce((sum, d) => sum + d._count, 0),
  };
  if (!pageDates.length) return { ...result, days: [] };

  const [meals, totals] = await Promise.all([
    prisma.meal.findMany({ where: { AND: [where, { mealDate: { in: pageDates } }] }, include }),
    dailyTotals(userId, toISO(pageDates.at(-1)!), toISO(pageDates[0]!)),
  ]);
  const sorted = meals.sort(byCategory).map(toMeal);
  const totalsByDate = new Map(totals.map((day) => [day.date, day]));
  return {
    ...result,
    days: pageDates.map(toISO).map((date) => ({
      date,
      summary: totalsByDate.get(date)!,
      meals: sorted.filter((meal) => meal.mealDate === date),
    })),
  };
}

export async function createMeal(userId: string, input: MealInput) {
  const { foodItems, mealDate, ...fields } = input;
  const meal = await prisma.$transaction(async (tx) => {
    await requireCategory(tx, userId, input.mealCategoryId);
    await saveToLibrary(tx, userId, foodItems);
    return tx.meal.create({
      data: { ...fields, userId, mealDate: toDate(mealDate), foodItems: { create: foodItems.map(toItemData) } },
      include,
    });
  });
  return toMeal(meal);
}

export async function updateMeal(userId: string, id: string, input: MealInput) {
  const { foodItems, mealDate, ...fields } = input;
  const meal = await prisma.$transaction(async (tx) => {
    if (!(await tx.meal.count({ where: { id, userId } }))) throw notFound("Meal");
    await requireCategory(tx, userId, input.mealCategoryId);
    await saveToLibrary(tx, userId, foodItems);
    return tx.meal.update({
      where: { id, userId },
      data: { ...fields, mealDate: toDate(mealDate), foodItems: { deleteMany: {}, create: foodItems.map(toItemData) } },
      include,
    });
  });
  return toMeal(meal);
}

export async function deleteMeal(userId: string, id: string) {
  const { count } = await prisma.meal.deleteMany({ where: { id, userId } });
  if (!count) throw notFound("Meal");
}

export async function duplicateMeal(userId: string, id: string, input: { mealDate: string; mealCategoryId?: string }) {
  const source = await getMeal(userId, id);
  return createMeal(userId, {
    title: source.title,
    notes: source.notes,
    mealDate: input.mealDate,
    mealCategoryId: input.mealCategoryId ?? source.category.id,
    foodItems: source.foodItems.map(({ id: _, totals: __, ...item }) => ({ ...item, saveToLibrary: false })),
  });
}

export async function addFoodItem(userId: string, mealId: string, input: FoodItemInput) {
  await prisma.$transaction(async (tx) => {
    const meal = await tx.meal.findFirst({ where: { id: mealId, userId }, include: { _count: { select: { foodItems: true } } } });
    if (!meal) throw notFound("Meal");
    if (meal._count.foodItems >= 50) throw new HttpError(409, "A meal can have up to 50 foods.");
    await saveToLibrary(tx, userId, [input]);
    await tx.foodItem.create({ data: { ...toItemData(input, meal._count.foodItems), mealId } });
  });
  return getMeal(userId, mealId);
}

async function findItem(tx: Tx, userId: string, id: string) {
  const item = await tx.foodItem.findFirst({ where: { id, meal: { userId } } });
  if (!item) throw notFound("Food item");
  return item;
}

export async function updateFoodItem(userId: string, id: string, input: FoodItemInput) {
  const mealId = await prisma.$transaction(async (tx) => {
    const item = await findItem(tx, userId, id);
    await saveToLibrary(tx, userId, [input]);
    await tx.foodItem.update({ where: { id }, data: toItemData(input, item.position) });
    return item.mealId;
  });
  return getMeal(userId, mealId);
}

export async function deleteFoodItem(userId: string, id: string) {
  const mealId = await prisma.$transaction(async (tx) => {
    const item = await findItem(tx, userId, id);
    if ((await tx.foodItem.count({ where: { mealId: item.mealId } })) === 1) {
      throw new HttpError(409, "This is the meal's only food. Delete the meal instead.");
    }
    await tx.foodItem.delete({ where: { id } });
    return item.mealId;
  });
  return getMeal(userId, mealId);
}

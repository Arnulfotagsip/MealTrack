import { prisma } from "../config/prisma.js";
import { Prisma } from "../generated/prisma/client.js";
import { HttpError, notFound } from "../utils/http-error.js";

const select = { id: true, name: true, isDefault: true } as const;

function duplicateName(error: unknown): never {
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
    throw new HttpError(409, "You already have a category with that name.", { name: "You already have a category with that name." });
  }
  throw error;
}

async function findCustom(userId: string, id: string) {
  const category = await prisma.mealCategory.findFirst({ where: { id, userId } });
  if (!category) throw notFound("Category");
  if (category.isDefault) throw new HttpError(403, "The built-in categories cannot be changed.");
  return category;
}

export async function listCategories(userId: string) {
  const rows = await prisma.mealCategory.findMany({
    where: { userId },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    select: { ...select, _count: { select: { meals: true } } },
  });
  return rows.map(({ _count, ...row }) => ({ ...row, mealCount: _count.meals }));
}

export const createCategory = (userId: string, name: string) =>
  prisma.mealCategory.create({ data: { userId, name, sortOrder: 100 }, select }).catch(duplicateName);

export async function updateCategory(userId: string, id: string, name: string) {
  await findCustom(userId, id);
  return prisma.mealCategory.update({ where: { id, userId }, data: { name }, select }).catch(duplicateName);
}

export async function deleteCategory(userId: string, id: string) {
  await findCustom(userId, id);
  const inUse = () => new HttpError(409, "This category has meals in it. Move or delete those meals first.");
  if (await prisma.meal.count({ where: { userId, mealCategoryId: id } })) throw inUse();
  await prisma.mealCategory.delete({ where: { id, userId } }).catch((error: unknown) => {
    // A meal was added in the meantime; the foreign key protected it.
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2003") throw inUse();
    throw error;
  });
}

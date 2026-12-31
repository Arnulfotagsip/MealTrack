import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import { prisma } from "../src/config/prisma.js";
import type { Prisma } from "../src/generated/prisma/client.js";

type Tx = Prisma.TransactionClient;
class Rollback extends Error {}

/** Runs against the real database, then always rolls back so no test data is kept. */
async function rolledBack(run: (tx: Tx) => Promise<void>) {
  await prisma
    .$transaction(
      async (tx) => {
        await run(tx);
        throw new Rollback();
      },
      { maxWait: 15_000, timeout: 20_000 },
    )
    .catch((error: unknown) => {
      if (!(error instanceof Rollback)) throw error;
    });
}

const createUser = (tx: Tx) =>
  tx.user.create({
    data: {
      name: "Schema Test",
      email: `schema-test-${randomUUID()}@example.test`,
      passwordHash: "not-a-real-hash",
      mealCategories: { create: { name: "Breakfast", isDefault: true } },
    },
    include: { mealCategories: true },
  });

const egg = { foodName: "Boiled egg", servingSize: "1 piece", calories: 78, protein: 6, carbohydrates: 0.6, fat: 5 };

async function createMeal(tx: Tx) {
  const user = await createUser(tx);
  const meal = await tx.meal.create({
    data: {
      userId: user.id,
      mealCategoryId: user.mealCategories[0]!.id,
      mealDate: new Date("2026-12-01"),
      foodItems: { create: [{ ...egg, quantity: 2 }, { ...egg, foodName: "Rice", quantity: 0.5 }] },
    },
    include: { foodItems: true },
  });
  return { user, meal };
}

afterAll(() => prisma.$disconnect());

describe.concurrent("database schema", () => {
  it("stores exact decimals and an unshifted meal date", () =>
    rolledBack(async (tx) => {
      const { meal } = await createMeal(tx);
      const saved = await tx.meal.findUniqueOrThrow({ where: { id: meal.id }, include: { foodItems: true } });
      expect(saved.mealDate.toISOString().slice(0, 10)).toBe("2026-12-01");
      expect(saved.foodItems.find((i) => i.foodName === "Boiled egg")!.carbohydrates.toString()).toBe("0.6");
    }));

  it("deletes a meal's food items with it", () =>
    rolledBack(async (tx) => {
      const { meal } = await createMeal(tx);
      await tx.meal.delete({ where: { id: meal.id } });
      expect(await tx.foodItem.count({ where: { mealId: meal.id } })).toBe(0);
    }));

  it("deletes everything a user owns, including categories in use", () =>
    rolledBack(async (tx) => {
      const { user } = await createMeal(tx);
      await tx.user.delete({ where: { id: user.id } });
      expect(await tx.meal.count({ where: { userId: user.id } })).toBe(0);
      expect(await tx.mealCategory.count({ where: { userId: user.id } })).toBe(0);
    }));

  it("refuses to delete a category that has meals", () =>
    expect(
      rolledBack(async (tx) => {
        const { user } = await createMeal(tx);
        await tx.mealCategory.delete({ where: { id: user.mealCategories[0]!.id } });
      }),
    ).rejects.toThrow(/foreign key/i));

  it("refuses a meal that uses another user's category", () =>
    expect(
      rolledBack(async (tx) => {
        const [owner, other] = [await createUser(tx), await createUser(tx)];
        await tx.meal.create({
          data: { userId: other.id, mealCategoryId: owner.mealCategories[0]!.id, mealDate: new Date("2026-12-01") },
        });
      }),
    ).rejects.toThrow(/foreign key/i));

  it("treats category names as duplicates regardless of case", () =>
    expect(
      rolledBack(async (tx) => {
        const user = await createUser(tx);
        await tx.mealCategory.create({ data: { userId: user.id, name: "BREAKFAST" } });
      }),
    ).rejects.toThrow(/unique/i));

  it("allows a Google-only user", () =>
    rolledBack(async (tx) => {
      const user = await tx.user.create({
        data: { name: "Google", email: `schema-test-${randomUUID()}@example.test`, googleId: randomUUID() },
      });
      expect(user.passwordHash).toBeNull();
    }));

  it("refuses a user with no way to sign in", () =>
    expect(
      rolledBack(async (tx) => {
        await tx.user.create({ data: { name: "None", email: `schema-test-${randomUUID()}@example.test` } });
      }),
    ).rejects.toThrow(/users_sign_in_method_check/));

  it.each([
    ["zero quantity", { quantity: 0 }, /food_items_quantity_check/],
    ["negative calories", { calories: -1 }, /food_items_nutrition_check/],
  ])("refuses %s", (_label, bad, message) =>
    expect(
      rolledBack(async (tx) => {
        const { meal } = await createMeal(tx);
        await tx.foodItem.create({ data: { ...egg, mealId: meal.id, ...bad } });
      }),
    ).rejects.toThrow(message));
});

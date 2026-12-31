import { prisma } from "../config/prisma.js";
import { addDays, eachDay, monthRange, toISO, weekStart } from "../utils/dates.js";
import { addTotals, divideTotals, emptyTotals, round, type Totals } from "../utils/nutrition.js";
import { getGoal } from "./goal.service.js";

export type DayTotals = Totals & { date: string; mealCount: number };

/** Totals for each day that has meals, always computed from the food items. */
export async function dailyTotals(userId: string, from: string, to: string): Promise<DayTotals[]> {
  const rows = await prisma.$queryRaw<(Totals & { date: Date; mealCount: number })[]>`
    SELECT m.meal_date AS "date",
           COUNT(DISTINCT m.id)::int AS "mealCount",
           COALESCE(SUM(f.calories * f.quantity), 0)::float8 AS "calories",
           COALESCE(SUM(f.protein * f.quantity), 0)::float8 AS "protein",
           COALESCE(SUM(f.carbohydrates * f.quantity), 0)::float8 AS "carbohydrates",
           COALESCE(SUM(f.fat * f.quantity), 0)::float8 AS "fat"
    FROM meals m
    LEFT JOIN food_items f ON f.meal_id = m.id
    WHERE m.user_id = ${userId}::uuid AND m.meal_date BETWEEN ${from}::date AND ${to}::date
    GROUP BY m.meal_date
    ORDER BY m.meal_date`;
  return rows.map((r) => ({
    date: toISO(r.date),
    mealCount: r.mealCount,
    calories: round(r.calories),
    protein: round(r.protein),
    carbohydrates: round(r.carbohydrates),
    fat: round(r.fat),
  }));
}

const emptyDay = (date: string): DayTotals => ({ date, mealCount: 0, ...emptyTotals() });

async function periodSummary(userId: string, from: string, to: string) {
  const recorded = await dailyTotals(userId, from, to);
  const byDate = new Map(recorded.map((day) => [day.date, day]));
  const totals = addTotals(recorded);
  return {
    from,
    to,
    days: eachDay(from, to).map((date) => byDate.get(date) ?? emptyDay(date)),
    totals,
    /** Averages only count days with meals; an unrecorded day is unknown, not zero. */
    averages: divideTotals(totals, recorded.length),
    recordedDays: recorded.length,
    mealCount: recorded.reduce((sum, day) => sum + day.mealCount, 0),
  };
}

export async function dailySummary(userId: string, date: string) {
  const [[day = emptyDay(date)], goal] = await Promise.all([dailyTotals(userId, date, date), getGoal(userId)]);
  if (!goal) return { ...day, goal: null, remaining: null, percent: null };
  const targets: Totals = {
    calories: goal.dailyCalories,
    protein: goal.dailyProtein,
    carbohydrates: goal.dailyCarbohydrates,
    fat: goal.dailyFat,
  };
  const map = (fn: (key: keyof Totals) => number): Totals => ({
    calories: fn("calories"),
    protein: fn("protein"),
    carbohydrates: fn("carbohydrates"),
    fat: fn("fat"),
  });
  return {
    ...day,
    goal: targets,
    remaining: map((key) => round(targets[key] - day[key])),
    percent: map((key) => (targets[key] > 0 ? Math.round((day[key] / targets[key]) * 100) : 0)),
  };
}

export const weeklySummary = (userId: string, date: string) => {
  const start = weekStart(date);
  return periodSummary(userId, start, addDays(start, 6));
};

export const monthlySummary = (userId: string, month: string) => {
  const { from, to } = monthRange(month);
  return periodSummary(userId, from, to);
};

function averageBy(days: DayTotals[], key: (date: string) => string) {
  const groups = new Map<string, DayTotals[]>();
  for (const day of days) groups.set(key(day.date), [...(groups.get(key(day.date)) ?? []), day]);
  return [...groups].map(([period, rows]) => ({ period, recordedDays: rows.length, ...divideTotals(addTotals(rows), rows.length) }));
}

export async function analytics(userId: string, from: string, to: string) {
  const [summary, topFoods, categories] = await Promise.all([
    periodSummary(userId, from, to),
    prisma.$queryRaw<{ foodName: string; times: number; calories: number }[]>`
      SELECT MODE() WITHIN GROUP (ORDER BY f.food_name) AS "foodName",
             COUNT(*)::int AS "times",
             SUM(f.calories * f.quantity)::float8 AS "calories"
      FROM food_items f JOIN meals m ON m.id = f.meal_id
      WHERE m.user_id = ${userId}::uuid AND m.meal_date BETWEEN ${from}::date AND ${to}::date
      GROUP BY lower(f.food_name)
      ORDER BY COUNT(*) DESC, SUM(f.calories * f.quantity) DESC, 1
      LIMIT 8`,
    prisma.$queryRaw<{ name: string; mealCount: number; averageCalories: number }[]>`
      SELECT c.name, COUNT(*)::int AS "mealCount", AVG(t.calories)::float8 AS "averageCalories"
      FROM (SELECT m.id, m.meal_category_id, COALESCE(SUM(f.calories * f.quantity), 0) AS calories
            FROM meals m LEFT JOIN food_items f ON f.meal_id = m.id
            WHERE m.user_id = ${userId}::uuid AND m.meal_date BETWEEN ${from}::date AND ${to}::date
            GROUP BY m.id) t
      JOIN meal_categories c ON c.id = t.meal_category_id
      GROUP BY c.id ORDER BY c.sort_order, c.created_at`,
  ]);
  const recorded = summary.days.filter((day) => day.mealCount > 0);
  const byCalories = [...recorded].sort((a, b) => a.calories - b.calories);
  return {
    ...summary,
    weekly: averageBy(recorded, weekStart),
    monthly: averageBy(recorded, (date) => date.slice(0, 7)),
    highestDay: byCalories.at(-1) ?? null,
    lowestDay: byCalories[0] ?? null,
    averageCaloriesPerMeal: summary.mealCount ? round(summary.totals.calories / summary.mealCount) : 0,
    topFoods: topFoods.map((food) => ({ ...food, calories: round(food.calories) })),
    categories: categories.map((c) => ({ ...c, averageCalories: round(c.averageCalories) })),
  };
}

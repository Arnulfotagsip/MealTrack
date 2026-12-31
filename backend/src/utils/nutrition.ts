import { Prisma } from "../generated/prisma/client.js";

export const NUTRIENTS = ["calories", "protein", "carbohydrates", "fat"] as const;
export type Nutrient = (typeof NUTRIENTS)[number];
export type Totals = Record<Nutrient, number>;

type Portion = { quantity: Prisma.Decimal } & Record<Nutrient, Prisma.Decimal>;

export const round = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;
export const emptyTotals = (): Totals => ({ calories: 0, protein: 0, carbohydrates: 0, fat: 0 });

/** Nutrition is stored for one serving, so every total is value * quantity. */
export function sumPortions(items: Portion[]): Totals {
  const total = (key: Nutrient) =>
    items.reduce((sum, item) => sum.add(item[key].mul(item.quantity)), new Prisma.Decimal(0)).toDecimalPlaces(2).toNumber();
  return { calories: total("calories"), protein: total("protein"), carbohydrates: total("carbohydrates"), fat: total("fat") };
}

export function addTotals(rows: Totals[]): Totals {
  const total = (key: Nutrient) => round(rows.reduce((sum, row) => sum + row[key], 0));
  return { calories: total("calories"), protein: total("protein"), carbohydrates: total("carbohydrates"), fat: total("fat") };
}

export function divideTotals(totals: Totals, by: number): Totals {
  if (by === 0) return emptyTotals();
  const part = (key: Nutrient) => round(totals[key] / by);
  return { calories: part("calories"), protein: part("protein"), carbohydrates: part("carbohydrates"), fat: part("fat") };
}

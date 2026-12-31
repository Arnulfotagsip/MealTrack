import type { Nutrient, Totals } from "@/types";

const whole = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
const decimal = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });
const precise = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });

export const kcal = (value: number) => whole.format(value);
export const grams = (value: number) => decimal.format(value);
export const amount = (value: number) => precise.format(value);

export const MACROS: { key: Exclude<Nutrient, "calories">; label: string; color: string }[] = [
  { key: "protein", label: "Protein", color: "var(--protein)" },
  { key: "carbohydrates", label: "Carbs", color: "var(--carbs)" },
  { key: "fat", label: "Fat", color: "var(--fat)" },
];

/** Share of energy from each macro, using 4 / 4 / 9 kcal per gram. */
export function macroShares(totals: Totals) {
  const energy = { protein: totals.protein * 4, carbohydrates: totals.carbohydrates * 4, fat: totals.fat * 9 };
  const sum = energy.protein + energy.carbohydrates + energy.fat;
  return MACROS.map((macro) => ({ ...macro, percent: sum ? (energy[macro.key] / sum) * 100 : 0 }));
}

export const plural = (count: number, word: string) => `${whole.format(count)} ${word}${count === 1 ? "" : "s"}`;
export const cx = (...classes: (string | false | null | undefined)[]) => classes.filter(Boolean).join(" ");

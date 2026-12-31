"use client";
import { Plus } from "lucide-react";
import { useState } from "react";
import { Loaded } from "@/components/ui/surface";
import { useCategories, useMeals } from "@/hooks/use-data";
import { kcal } from "@/utils/format";
import { MealCard } from "./meal-card";
import { MealDialog } from "./meal-dialog";

/** A day's meals by category. Built-in categories always show; custom ones show once used, or all with `showAll`. */
export function DayMeals({ date, showAll }: { date: string; showAll?: boolean }) {
  const meals = useMeals(date);
  const categories = useCategories();
  const [adding, setAdding] = useState<string>();
  return (
    <Loaded query={meals} skeleton="h-80">
      {(list) => (
        <Loaded query={categories} skeleton="h-80">
          {(all) => (
            <div className="space-y-5">
              {all
                .map((category) => ({ category, meals: list.filter((meal) => meal.category.id === category.id) }))
                .filter((group) => showAll || group.category.isDefault || group.meals.length > 0)
                .map((group) => (
                  <section key={group.category.id}>
                    <div className="mb-2 flex items-center justify-between gap-3">
                      <h3 className="min-w-0 font-display font-semibold break-words">
                        {group.category.name}
                        {group.meals.length > 0 && (
                          <span className="ml-2 font-sans text-sm font-normal text-muted">
                            {kcal(group.meals.reduce((sum, meal) => sum + meal.totals.calories, 0))} kcal
                          </span>
                        )}
                      </h3>
                      <button type="button" aria-label={`Add ${group.category.name}`} onClick={() => setAdding(group.category.id)} className="flex min-h-9 shrink-0 items-center gap-1 rounded-lg px-2 text-sm font-medium text-primary hover:bg-soft">
                        <Plus aria-hidden className="size-4" />Add
                      </button>
                    </div>
                    {group.meals.length ? (
                      <div className="space-y-3">{group.meals.map((meal) => <MealCard key={meal.id} meal={meal} />)}</div>
                    ) : (
                      <p className="rounded-2xl border border-dashed border-border px-4 py-3 text-sm text-muted">Nothing recorded</p>
                    )}
                  </section>
                ))}
              {adding && <MealDialog date={date} categoryId={adding} onClose={() => setAdding(undefined)} />}
            </div>
          )}
        </Loaded>
      )}
    </Loaded>
  );
}

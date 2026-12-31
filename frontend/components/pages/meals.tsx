"use client";
import { ChevronLeft, ChevronRight, Plus, Tags } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { CategoryDialog } from "@/components/meals/category-dialog";
import { DayMeals } from "@/components/meals/day-meals";
import { MealDialog } from "@/components/meals/meal-dialog";
import { ProgressBar } from "@/components/meals/nutrition";
import { Button, IconButton } from "@/components/ui/button";
import { Card, Loaded, PageHeader } from "@/components/ui/surface";
import { useDaily, useSave } from "@/hooks/use-data";
import { useToday } from "@/hooks/use-today";
import { categoryService } from "@/services";
import { addDays, formatLong, relativeDay } from "@/utils/dates";
import { MACROS } from "@/utils/format";

export function MealsPage() {
  const today = useToday();
  const [picked, setPicked] = useState<string>();
  const date = picked ?? today;
  const [open, setOpen] = useState<"meal" | "category" | null>(null);
  const summary = useDaily(date);
  const saveCategory = useSave((input: { name: string }) => categoryService.save(input));
  const go = (next: string) => setPicked(next === today ? undefined : next);
  return (
    <>
      <PageHeader title="Daily meals" note={formatLong(date)}>
        <Button variant="secondary" onClick={() => setOpen("category")}><Tags aria-hidden className="size-4" />New category</Button>
        <Button onClick={() => setOpen("meal")}><Plus aria-hidden className="size-4" />Add meal</Button>
      </PageHeader>
      <Card className="mb-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1">
            <IconButton label="Previous day" onClick={() => go(addDays(date, -1))}><ChevronLeft /></IconButton>
            <span aria-live="polite" className="min-w-28 text-center font-display font-semibold">{relativeDay(date, today)}</span>
            <IconButton label="Next day" onClick={() => go(addDays(date, 1))}><ChevronRight /></IconButton>
          </div>
          <div className="flex gap-2">
            {date !== today && <Button variant="ghost" onClick={() => go(today)}>Go to today</Button>}
            <input type="date" aria-label="Choose a date" value={date} onChange={(event) => event.target.value && go(event.target.value)} className="h-11 rounded-xl border border-border bg-card px-3 text-base sm:h-10 sm:text-sm" />
          </div>
        </div>
        <Loaded query={summary} skeleton="h-16">
          {(day) => (
            <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-4">
              <ProgressBar label="Calories" value={day.calories} goal={day.goal?.calories ?? null} unit="kcal" color="var(--calories)" />
              {MACROS.map((macro) => <ProgressBar key={macro.key} label={macro.label} value={day[macro.key]} goal={day.goal?.[macro.key] ?? null} unit="g" color={macro.color} />)}
            </div>
          )}
        </Loaded>
      </Card>
      <DayMeals date={date} showAll />
      {open === "meal" && <MealDialog date={date} onClose={() => setOpen(null)} />}
      {open === "category" && (
        <CategoryDialog
          onSave={async (input) => {
            await saveCategory.mutateAsync(input);
            toast.success("Category added");
          }}
          onClose={() => setOpen(null)}
        />
      )}
    </>
  );
}

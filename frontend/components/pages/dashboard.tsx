"use client";
import { CalendarDays, History, Plus, Scale, UtensilsCrossed } from "lucide-react";
import { useState } from "react";
import { CalorieChart } from "@/components/charts/charts";
import { DayMeals } from "@/components/meals/day-meals";
import { FoodDialog } from "@/components/meals/food-dialog";
import { MealDialog } from "@/components/meals/meal-dialog";
import { ProgressBar } from "@/components/meals/nutrition";
import { WeightDialog } from "@/components/meals/weight-dialog";
import { Button, LinkButton } from "@/components/ui/button";
import { Card, CardTitle, Loaded, PageHeader } from "@/components/ui/surface";
import { useDaily, useUser, useWeekly, useWeights } from "@/hooks/use-data";
import { useToday } from "@/hooks/use-today";
import type { DailySummary } from "@/types";
import { formatLong, formatMedium, formatWeekday } from "@/utils/dates";
import { grams, kcal, MACROS, plural } from "@/utils/format";

function CalorieRing({ day }: { day: DailySummary }) {
  const percent = day.percent?.calories ?? 0;
  const left = day.remaining?.calories ?? null;
  const size = 2 * Math.PI * 52;
  return (
    <div className="relative mx-auto size-52 shrink-0">
      <svg viewBox="0 0 120 120" aria-hidden className="size-full -rotate-90">
        <circle cx="60" cy="60" r="52" fill="none" stroke="var(--sunken)" strokeWidth="10" />
        {percent > 0 && (
          <circle cx="60" cy="60" r="52" fill="none" stroke="var(--calories)" strokeWidth="10" strokeLinecap="round" strokeDasharray={`${(Math.min(percent, 100) / 100) * size} ${size}`} className="transition-[stroke-dasharray] duration-500" />
        )}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="figure text-4xl font-semibold">{kcal(left === null ? day.calories : Math.abs(left))}</span>
        <span className="text-sm text-muted">{left === null ? "kcal eaten" : left >= 0 ? "kcal left" : "kcal over"}</span>
      </div>
    </div>
  );
}

function TodayCard({ today }: { today: string }) {
  return (
    <Loaded query={useDaily(today)} skeleton="h-96 lg:col-span-2">
      {(day) => (
        <Card className="lg:col-span-2">
          <CardTitle
            note={`${plural(day.mealCount, "meal")} recorded`}
            action={!day.goal && <LinkButton href="/goals" variant="soft">Set your goals</LinkButton>}
          >
            Today&apos;s nutrition
          </CardTitle>
          <div className="flex flex-col items-center gap-8 sm:flex-row">
            <CalorieRing day={day} />
            <div className="w-full min-w-0 flex-1 space-y-3">
              <ProgressBar label="Calories" value={day.calories} goal={day.goal?.calories ?? null} unit="kcal" color="var(--calories)" />
              {MACROS.map((macro) => (
                <ProgressBar key={macro.key} label={macro.key === "carbohydrates" ? "Carbohydrates" : macro.label} value={day[macro.key]} goal={day.goal?.[macro.key] ?? null} unit="g" color={macro.color} />
              ))}
            </div>
          </div>
        </Card>
      )}
    </Loaded>
  );
}

function WeekCard({ today, goal }: { today: string; goal?: number }) {
  return (
    <Loaded query={useWeekly(today)} skeleton="h-64">
      {(week) => (
        <Card>
          <CardTitle note={week.recordedDays ? `${kcal(week.averages.calories)} kcal a day on average${goal ? `. Dashed line: ${kcal(goal)} goal` : ""}` : "No meals recorded yet"}>This week</CardTitle>
          <CalorieChart height={150} goal={goal} data={week.days.map((day) => ({ label: formatWeekday(day.date), title: formatMedium(day.date), ...(day.mealCount > 0 && { calories: day.calories }) }))} />
        </Card>
      )}
    </Loaded>
  );
}

function WeightCard({ onUpdate }: { onUpdate: () => void }) {
  return (
    <Loaded query={useWeights()} skeleton="h-28">
      {({ current, difference, records }) => (
        <Card className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-sm text-muted">Current weight</h2>
            {current ? (
              <>
                <p className="figure text-2xl font-semibold">{grams(current.weight)} kg</p>
                <p className="text-xs text-muted">
                  {records.length > 1 && difference !== null ? (difference === 0 ? "No change since you started" : `${grams(Math.abs(difference))} kg ${difference < 0 ? "down" : "up"} since you started`) : formatMedium(current.recordedAt)}
                </p>
              </>
            ) : (
              <p className="mt-1 text-sm">Not recorded yet</p>
            )}
          </div>
          <Button variant="soft" onClick={onUpdate}>Update</Button>
        </Card>
      )}
    </Loaded>
  );
}

export function DashboardPage() {
  const today = useToday();
  const { data: user } = useUser();
  const { data: day } = useDaily(today);
  const [open, setOpen] = useState<"meal" | "food" | "weight" | null>(null);
  const close = () => setOpen(null);
  return (
    <>
      <PageHeader title={`Hello, ${user?.name.split(" ")[0] ?? ""}`} note={formatLong(today)}>
        <Button onClick={() => setOpen("meal")}><Plus aria-hidden className="size-4" />Add meal</Button>
        <Button variant="secondary" onClick={() => setOpen("food")}><UtensilsCrossed aria-hidden className="size-4" />Add food</Button>
        <Button variant="secondary" onClick={() => setOpen("weight")}><Scale aria-hidden className="size-4" />Update weight</Button>
      </PageHeader>
      <div className="grid gap-5 lg:grid-cols-3">
        <TodayCard today={today} />
        <div className="space-y-5">
          <WeekCard today={today} goal={day?.goal?.calories} />
          <WeightCard onUpdate={() => setOpen("weight")} />
        </div>
      </div>
      <section className="mt-8">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-xl font-semibold">Today&apos;s meals</h2>
          <div className="flex flex-wrap gap-2">
            <LinkButton href="/calendar" variant="secondary"><CalendarDays aria-hidden className="size-4" />Calendar</LinkButton>
            <LinkButton href="/history" variant="secondary"><History aria-hidden className="size-4" />Meal history</LinkButton>
          </div>
        </div>
        <DayMeals date={today} />
      </section>
      {open === "meal" && <MealDialog date={today} onClose={close} />}
      {open === "food" && <FoodDialog onClose={close} />}
      {open === "weight" && <WeightDialog onClose={close} />}
    </>
  );
}

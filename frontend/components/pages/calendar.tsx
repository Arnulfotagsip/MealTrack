"use client";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { useState } from "react";
import { DayMeals } from "@/components/meals/day-meals";
import { MealDialog } from "@/components/meals/meal-dialog";
import { NutritionLine } from "@/components/meals/nutrition";
import { Button, IconButton } from "@/components/ui/button";
import { MonthPicker } from "@/components/ui/month-picker";
import { Card, Loaded, PageHeader } from "@/components/ui/surface";
import { useDaily, useMonthly } from "@/hooks/use-data";
import { useToday } from "@/hooks/use-today";
import type { DayTotals } from "@/types";
import { addMonths, formatLong, formatMonth, leadingBlanks } from "@/utils/dates";
import { cx, kcal, plural } from "@/utils/format";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function DayCell({ day, selected, isToday, onSelect }: { day: DayTotals; selected: boolean; isToday: boolean; onSelect: () => void }) {
  const recorded = day.mealCount > 0;
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      aria-label={`${formatLong(day.date)}, ${recorded ? `${plural(day.mealCount, "meal")}, ${kcal(day.calories)} kcal` : "no meals recorded"}`}
      className={cx(
        "flex min-h-14 min-w-0 flex-col items-center justify-between rounded-xl p-1.5 text-sm transition-colors sm:min-h-20 sm:items-start sm:p-2.5",
        recorded ? "bg-soft text-on-soft hover:brightness-95 dark:hover:brightness-110" : "bg-sunken text-muted hover:text-foreground",
        selected && "ring-2 ring-primary ring-offset-2 ring-offset-card",
      )}
    >
      <span className={cx("figure", isToday && "rounded-md bg-primary px-1.5 font-semibold text-on-primary")}>{Number(day.date.slice(8))}</span>
      {recorded ? (
        <span className="w-full min-w-0 sm:text-left">
          <span className="block text-[11px] font-semibold tabular-nums sm:text-sm">{kcal(day.calories)}</span>
          <span className="hidden text-xs sm:block">{plural(day.mealCount, "meal")}</span>
        </span>
      ) : null}
    </button>
  );
}

export function CalendarPage() {
  const today = useToday();
  const [selected, setSelected] = useState(today);
  const [month, setMonth] = useState(today.slice(0, 7));
  const [adding, setAdding] = useState(false);
  const calendar = useMonthly(month);
  const daily = useDaily(selected);
  return (
    <>
      <PageHeader title="Meal calendar" note="Pick any date to see what you ate." />
      <Card className="mb-8">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1">
            <IconButton label="Previous month" onClick={() => setMonth(addMonths(month, -1))}><ChevronLeft /></IconButton>
            <h2 aria-live="polite" className="min-w-40 text-center font-display text-lg font-semibold">{formatMonth(month)}</h2>
            <IconButton label="Next month" onClick={() => setMonth(addMonths(month, 1))}><ChevronRight /></IconButton>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="soft" onClick={() => { setMonth(today.slice(0, 7)); setSelected(today); }}>Today</Button>
            <MonthPicker month={month} today={today} onChange={setMonth} />
          </div>
        </div>
        <Loaded query={calendar} skeleton="h-96">
          {(data) => (
            <>
              <div className="grid grid-cols-7 gap-1 sm:gap-2">
                {WEEKDAYS.map((name) => <div key={name} className="pb-1 text-center text-xs text-muted sm:text-left">{name}</div>)}
                {Array.from({ length: leadingBlanks(month) }, (_, i) => <div key={i} />)}
                {data.days.map((day) => <DayCell key={day.date} day={day} selected={day.date === selected} isToday={day.date === today} onSelect={() => setSelected(day.date)} />)}
              </div>
              <div className="mt-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 text-sm text-muted">
                <ul className="flex flex-wrap gap-4">
                  <li className="flex items-center gap-2"><span aria-hidden className="size-3.5 rounded bg-soft ring-1 ring-primary/30" />Meals recorded</li>
                  <li className="flex items-center gap-2"><span aria-hidden className="size-3.5 rounded bg-sunken ring-1 ring-border" />No meals</li>
                  <li className="flex items-center gap-2"><span aria-hidden className="size-3.5 rounded ring-2 ring-primary" />Selected</li>
                </ul>
                <p>{data.recordedDays ? `${plural(data.recordedDays, "day")} recorded, ${kcal(data.averages.calories)} kcal a day on average` : "Nothing recorded this month"}</p>
              </div>
            </>
          )}
        </Loaded>
      </Card>
      <section aria-live="polite">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-semibold">{formatLong(selected)}</h2>
            {daily.data && (daily.data.mealCount ? <NutritionLine totals={daily.data} className="mt-1" /> : <p className="mt-1 text-sm text-muted">No meals recorded</p>)}
          </div>
          <Button onClick={() => setAdding(true)}><Plus aria-hidden className="size-4" />Add meal</Button>
        </div>
        <DayMeals date={selected} />
      </section>
      {adding && <MealDialog date={selected} onClose={() => setAdding(false)} />}
    </>
  );
}

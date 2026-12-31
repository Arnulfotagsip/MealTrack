"use client";
import { ChartColumn } from "lucide-react";
import { useState } from "react";
import { BarList, CalorieChart, MacroChart, MacroSplit, type Point } from "@/components/charts/charts";
import { LinkButton } from "@/components/ui/button";
import { FormError, TextField } from "@/components/ui/form";
import { Card, CardTitle, EmptyState, Loaded, PageHeader, Segmented } from "@/components/ui/surface";
import { useAnalytics, useGoal } from "@/hooks/use-data";
import { useToday } from "@/hooks/use-today";
import type { Analytics, PeriodAverage } from "@/types";
import { addDays, addMonths, formatMedium, formatMonth, formatMonthShort, formatShort, monthRange } from "@/utils/dates";
import { cx, grams, kcal, plural } from "@/utils/format";

type Range = "7" | "30" | "month" | "previous" | "90" | "custom";
type View = "daily" | "weekly" | "monthly";

const RANGES: { value: Range; label: string }[] = [
  { value: "7", label: "Last 7 days" },
  { value: "30", label: "Last 30 days" },
  { value: "month", label: "This month" },
  { value: "previous", label: "Last month" },
  { value: "90", label: "Last 3 months" },
  { value: "custom", label: "Custom" },
];

function rangeDates(range: Exclude<Range, "custom">, today: string) {
  const month = today.slice(0, 7);
  if (range === "month") return monthRange(month);
  if (range === "previous") return monthRange(addMonths(month, -1));
  return { from: addDays(today, 1 - Number(range)), to: today };
}

const averagePoints = (rows: PeriodAverage[], label: (p: string) => string, title: (p: string) => string): Point[] =>
  rows.map((row) => ({ ...row, label: label(row.period), title: `${title(row.period)}, daily average` }));

const POINTS: Record<View, (data: Analytics) => Point[]> = {
  daily: (data) =>
    data.days.map((day) => ({
      label: formatShort(day.date),
      title: formatMedium(day.date),
      ...(day.mealCount > 0 && { calories: day.calories, protein: day.protein, carbohydrates: day.carbohydrates, fat: day.fat }),
    })),
  weekly: (data) => averagePoints(data.weekly, formatShort, (period) => `Week of ${formatMedium(period)}`),
  monthly: (data) => averagePoints(data.monthly, formatMonthShort, formatMonth),
};

const Stat = ({ label, value, unit, note }: { label: string; value: string; unit?: string; note?: string }) => (
  <Card>
    <p className="text-sm text-muted">{label}</p>
    <p className="figure mt-1 text-2xl font-semibold">{value}{unit && <span className="ml-1 font-sans text-sm font-normal tracking-normal text-muted">{unit}</span>}</p>
    {note && <p className="mt-1 text-xs text-muted">{note}</p>}
  </Card>
);

function DataTable({ points }: { points: Point[] }) {
  const rows = points.filter((point) => point.calories !== undefined);
  return (
    <details className="mt-4 text-sm">
      <summary className="py-1 font-medium text-primary">View as table</summary>
      <div className="mt-2 max-h-72 overflow-auto">
        <table className="w-full text-right tabular-nums">
          <thead className="sticky top-0 bg-card text-muted">
            <tr>{["Period", "kcal", "Protein", "Carbs", "Fat"].map((name, i) => <th key={name} scope="col" className={cx("py-2 pl-3 font-medium", i === 0 && "pl-0 text-left")}>{name}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map((row) => (
              <tr key={row.title}>
                <th scope="row" className="py-2 text-left font-normal">{row.title}</th>
                <td className="pl-3">{kcal(row.calories ?? 0)}</td>
                <td className="pl-3">{grams(row.protein ?? 0)}g</td>
                <td className="pl-3">{grams(row.carbohydrates ?? 0)}g</td>
                <td className="pl-3">{grams(row.fat ?? 0)}g</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

function Report({ data, goal }: { data: Analytics; goal?: number }) {
  const [view, setView] = useState<View>("daily");
  const points = POINTS[view](data);
  const { highestDay, lowestDay } = data;
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
        <Stat label="Average per day" value={kcal(data.averages.calories)} unit="kcal" note={`Across ${plural(data.recordedDays, "recorded day")}`} />
        <Stat label="Highest day" value={highestDay ? kcal(highestDay.calories) : "–"} unit="kcal" note={highestDay ? formatMedium(highestDay.date) : undefined} />
        <Stat label="Lowest day" value={lowestDay ? kcal(lowestDay.calories) : "–"} unit="kcal" note={lowestDay ? formatMedium(lowestDay.date) : undefined} />
        <Stat label="Meals recorded" value={kcal(data.mealCount)} note={`${kcal(data.averageCaloriesPerMeal)} kcal per meal on average`} />
      </div>
      <Segmented label="Group by" value={view} onChange={setView} options={[{ value: "daily", label: "Daily" }, { value: "weekly", label: "Weekly average" }, { value: "monthly", label: "Monthly average" }]} />
      <Card>
        <CardTitle note={`${view === "daily" ? "Days without meals are left blank" : "Average per recorded day"}${goal ? `. Dashed line: your ${kcal(goal)} kcal goal` : ""}`}>Calories</CardTitle>
        <CalorieChart data={points} goal={goal} />
        <DataTable points={points} />
      </Card>
      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2"><CardTitle>Protein, carbs and fat</CardTitle><MacroChart data={points} /></Card>
        <Card><CardTitle note="Share of calories, with daily averages">Macro split</CardTitle><MacroSplit totals={data.averages} /></Card>
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardTitle>Average calories by meal</CardTitle>
          <BarList rows={data.categories.map((row) => ({ name: row.name, value: row.averageCalories, text: `${kcal(row.averageCalories)} kcal`, note: plural(row.mealCount, "meal") }))} />
        </Card>
        <Card>
          <CardTitle>Foods you eat most</CardTitle>
          <BarList rows={data.topFoods.map((row) => ({ name: row.foodName, value: row.times, text: plural(row.times, "time"), note: `${kcal(row.calories)} kcal in total` }))} />
        </Card>
      </div>
    </div>
  );
}

export function AnalyticsPage() {
  const today = useToday();
  const goal = useGoal();
  const [range, setRange] = useState<Range>("30");
  const [custom, setCustom] = useState(() => rangeDates("30", today));
  const { from, to } = range === "custom" ? custom : rangeDates(range, today);
  const analytics = useAnalytics(from, to);
  const invalid = !from || !to || from > to;
  return (
    <>
      <PageHeader title="Analytics" note={invalid ? undefined : `${formatMedium(from)} to ${formatMedium(to)}`} />
      <div className="mb-5 space-y-4">
        <Segmented label="Date range" value={range} options={RANGES} onChange={(next) => { if (next === "custom") setCustom({ from, to }); setRange(next); }} />
        {range === "custom" && (
          <div className="grid max-w-md grid-cols-2 gap-3">
            <TextField label="From" type="date" value={from} onChange={(event) => setCustom({ from: event.target.value, to })} />
            <TextField label="To" type="date" value={to} onChange={(event) => setCustom({ from, to: event.target.value })} />
          </div>
        )}
      </div>
      {invalid ? (
        <FormError>Choose a start date that is on or before the end date.</FormError>
      ) : (
        <Loaded query={analytics} skeleton="h-96">
          {(data) =>
            data.recordedDays ? (
              <div className={cx("transition-opacity", analytics.isPlaceholderData && "opacity-60")}><Report data={data} goal={goal.data?.dailyCalories} /></div>
            ) : (
              <Card>
                <EmptyState icon={ChartColumn} title="No meals in this period" action={<LinkButton href="/meals">Record a meal</LinkButton>}>
                  Record a few days of meals and your trends will appear here.
                </EmptyState>
              </Card>
            )
          }
        </Loaded>
      )}
    </>
  );
}

"use client";
import { ChevronLeft, ChevronRight, History as HistoryIcon, SearchX } from "lucide-react";
import { useState } from "react";
import { MealCard } from "@/components/meals/meal-card";
import { NutritionLine } from "@/components/meals/nutrition";
import { Button, LinkButton } from "@/components/ui/button";
import { SelectField, TextField } from "@/components/ui/form";
import { MonthPicker } from "@/components/ui/month-picker";
import { Card, EmptyState, Loaded, PageHeader } from "@/components/ui/surface";
import { useCategories, useHistory } from "@/hooks/use-data";
import { useDebounced, useToday } from "@/hooks/use-today";
import { formatLong, monthRange } from "@/utils/dates";
import { cx, plural } from "@/utils/format";

type Period = "all" | "month" | "date";

export function HistoryPage() {
  const today = useToday();
  const categories = useCategories();
  const [period, setPeriod] = useState<Period>("all");
  const [month, setMonth] = useState(today.slice(0, 7));
  const [date, setDate] = useState(today);
  const [categoryId, setCategoryId] = useState("");
  const [search, setSearch] = useState("");
  const term = useDebounced(search.trim());
  const range = period === "month" ? monthRange(month) : period === "date" ? { from: date, to: date } : {};

  // Remembering which filters the page number belongs to returns to page 1 when they change.
  const key = JSON.stringify([range, categoryId, term]);
  const [paging, setPaging] = useState({ key, page: 1 });
  const page = paging.key === key ? paging.page : 1;
  const history = useHistory({ ...range, categoryId, search: term, page });
  const filtered = period !== "all" || Boolean(categoryId || term);

  function turn(next: number) {
    setPaging({ key, page: next });
    window.scrollTo({ top: 0 });
  }
  function clear() {
    setPeriod("all");
    setCategoryId("");
    setSearch("");
  }
  return (
    <>
      <PageHeader title="Meal history" note="Everything you've recorded, newest first." />
      <Card className="mb-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <TextField label="Search foods" type="search" placeholder="e.g. adobo" value={search} onChange={(event) => setSearch(event.target.value)} />
          <SelectField label="Category" value={categoryId} onChange={(event) => setCategoryId(event.target.value)}>
            <option value="">All categories</option>
            {categories.data?.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
          </SelectField>
          <SelectField label="Period" value={period} onChange={(event) => setPeriod(event.target.value as Period)}>
            <option value="all">All time</option>
            <option value="month">One month</option>
            <option value="date">One date</option>
          </SelectField>
          <div className="flex items-end">
            {period === "month" && <MonthPicker month={month} today={today} onChange={setMonth} />}
            {period === "date" && <TextField className="w-full" label="Date" type="date" value={date} onChange={(event) => event.target.value && setDate(event.target.value)} />}
          </div>
        </div>
      </Card>
      <Loaded query={history} skeleton="h-96">
        {(result) =>
          result.days.length === 0 ? (
            <Card>
              {result.dayCount > 0 ? (
                <EmptyState icon={HistoryIcon} title="Nothing left on this page" action={<Button variant="secondary" onClick={() => turn(result.pageCount)}>Go to the last page</Button>} />
              ) : filtered ? (
                <EmptyState icon={SearchX} title="No meals match these filters" action={<Button variant="secondary" onClick={clear}>Clear filters</Button>} />
              ) : (
                <EmptyState icon={HistoryIcon} title="Your history starts with your first meal" action={<LinkButton href="/meals">Record a meal</LinkButton>}>
                  Every meal you record stays here for as long as you keep your account.
                </EmptyState>
              )}
            </Card>
          ) : (
            <div className={cx("transition-opacity", history.isPlaceholderData && "opacity-60")}>
              <p className="mb-4 text-sm text-muted">{plural(result.mealCount, "meal")} across {plural(result.dayCount, "day")}</p>
              <div className="space-y-8">
                {result.days.map((day) => (
                  <section key={day.date}>
                    <h2 className="font-display text-lg font-semibold">{formatLong(day.date)}</h2>
                    <div className="mt-1 mb-3 flex flex-wrap items-baseline gap-x-3">
                      <span className="text-sm text-muted">Day total</span>
                      <NutritionLine totals={day.summary} />
                    </div>
                    <div className="grid items-start gap-3 lg:grid-cols-2">{day.meals.map((meal) => <MealCard key={meal.id} meal={meal} showCategory />)}</div>
                  </section>
                ))}
              </div>
              {result.pageCount > 1 && (
                <nav aria-label="Pages" className="mt-8 flex items-center justify-center gap-3">
                  <Button variant="secondary" disabled={page <= 1} onClick={() => turn(page - 1)}><ChevronLeft aria-hidden className="size-4" />Newer</Button>
                  <span className="text-sm text-muted">Page {result.page} of {result.pageCount}</span>
                  <Button variant="secondary" disabled={page >= result.pageCount} onClick={() => turn(page + 1)}>Older<ChevronRight aria-hidden className="size-4" /></Button>
                </nav>
              )}
            </div>
          )
        }
      </Loaded>
    </>
  );
}

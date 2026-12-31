"use client";
import { MONTH_NAMES } from "@/utils/dates";

const select = "h-11 rounded-xl border border-border bg-card px-3 text-base sm:h-10 sm:text-sm";

/** Month and year menus; browser support for month inputs is too uneven to rely on. */
export function MonthPicker({ month, today, onChange }: { month: string; today: string; onChange: (month: string) => void }) {
  const [year, index] = month.split("-");
  const thisYear = Number(today.slice(0, 4));
  const first = Math.min(thisYear - 20, Number(year));
  const last = Math.max(thisYear + 1, Number(year));
  return (
    <div className="flex gap-2">
      <select aria-label="Month" value={index} onChange={(event) => onChange(`${year}-${event.target.value}`)} className={select}>
        {MONTH_NAMES.map((name, i) => <option key={name} value={String(i + 1).padStart(2, "0")}>{name}</option>)}
      </select>
      <select aria-label="Year" value={year} onChange={(event) => onChange(`${event.target.value}-${index}`)} className={select}>
        {Array.from({ length: last - first + 1 }, (_, i) => String(last - i)).map((option) => <option key={option}>{option}</option>)}
      </select>
    </div>
  );
}

import type { Totals } from "@/types";
import { cx, grams, kcal, MACROS } from "@/utils/format";

/** One-line totals: calories first, then each macro with its colour key. */
export function NutritionLine({ totals, className }: { totals: Totals; className?: string }) {
  return (
    <p className={cx("flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm text-muted", className)}>
      <span><b className="figure font-semibold text-foreground">{kcal(totals.calories)}</b> kcal</span>
      {MACROS.map((macro) => (
        <span key={macro.key} className="inline-flex items-baseline gap-1.5">
          <span aria-hidden className="size-2 rounded-full" style={{ background: macro.color }} />
          {macro.label} <span className="tabular-nums text-foreground">{grams(totals[macro.key])}g</span>
        </span>
      ))}
    </p>
  );
}

export function ProgressBar({ label, value, goal, unit, color }: { label: string; value: number; goal: number | null; unit: string; color: string }) {
  const show = unit === "kcal" ? kcal : grams;
  const suffix = unit === "kcal" ? " kcal" : unit;
  const percent = goal ? Math.round((value / goal) * 100) : 0;
  const left = goal === null ? null : goal - value;
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="font-medium">{label}</span>
        <span className="text-muted">
          <b className="figure text-base font-semibold text-foreground">{show(value)}</b>
          {goal !== null && ` / ${show(goal)}`}{suffix}
        </span>
      </div>
      {left !== null && (
        <>
          <div
            role="progressbar"
            aria-label={`${label} goal`}
            aria-valuenow={Math.min(percent, 100)}
            aria-valuetext={`${percent}% of goal`}
            className="mt-2 h-2.5 overflow-hidden rounded-full bg-sunken"
          >
            <div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${Math.min(percent, 100)}%`, background: color }} />
          </div>
          <p className="mt-1 flex justify-between text-xs text-muted">
            <span>{percent}%</span>
            <span>{left >= 0 ? `${show(left)}${suffix} left` : `${show(-left)}${suffix} over`}</span>
          </p>
        </>
      )}
    </div>
  );
}

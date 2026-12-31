"use client";
import type { ReactElement, ReactNode } from "react";
import { Bar, BarChart, CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { Totals } from "@/types";
import { grams, kcal, macroShares, MACROS } from "@/utils/format";

const axis = { stroke: "var(--muted)", fontSize: 12, tickLine: false, axisLine: false } as const;
const grid = <CartesianGrid vertical={false} stroke="var(--border)" />;

const Frame = ({ label, children, height = 260 }: { label: string; children: ReactElement; height?: number }) => (
  <div role="img" aria-label={label} style={{ height }} className="w-full min-w-0 [&_*]:outline-none">
    <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 320, height }}>{children}</ResponsiveContainer>
  </div>
);

type Row = { name: string; value: ReactNode; color?: string };
function Tip({ title, rows }: { title: ReactNode; rows: Row[] }) {
  return (
    <div className="rounded-xl border border-border bg-card px-3 py-2 text-sm shadow-card">
      <p className="mb-1 font-medium">{title}</p>
      {rows.map((row) => (
        <p key={row.name} className="flex items-center gap-2 text-muted">
          {row.color && <span aria-hidden className="size-2 rounded-full" style={{ background: row.color }} />}
          {row.name}<span className="ml-auto pl-3 text-foreground tabular-nums">{row.value}</span>
        </p>
      ))}
    </div>
  );
}

export type Point = Partial<Totals> & { label: string; title: string };

/** Bars for calories. Periods without records leave a gap rather than showing zero. */
export function CalorieChart({ data, goal, height }: { data: Point[]; goal?: number; height?: number }) {
  const highest = Math.max(goal ?? 0, ...data.map((point) => point.calories ?? 0));
  return (
    <Frame label="Bar chart of calories. The same numbers are in the table below." height={height}>
      <BarChart data={data} margin={{ top: 16, right: 4, bottom: 0, left: 0 }}>
        {grid}
        <XAxis dataKey="label" {...axis} minTickGap={16} />
        <YAxis {...axis} width={48} tickFormatter={kcal} domain={[0, Math.ceil((highest * 1.05) / 100) * 100 || 100]} />
        <Tooltip
          cursor={{ fill: "var(--sunken)" }}
          content={({ active, payload }) => {
            const point = payload?.[0]?.payload as Point | undefined;
            return active && point?.calories !== undefined ? <Tip title={point.title} rows={[{ name: "Calories", value: `${kcal(point.calories)} kcal` }]} /> : null;
          }}
        />
        <Bar dataKey="calories" fill="var(--calories)" radius={[4, 4, 0, 0]} maxBarSize={36} isAnimationActive={false} />
        {goal && (
          <ReferenceLine y={goal} stroke="var(--foreground)" strokeDasharray="4 4" />
        )}
      </BarChart>
    </Frame>
  );
}

export function MacroChart({ data }: { data: Point[] }) {
  return (
    <>
      <ul className="mb-2 flex flex-wrap gap-4 text-sm text-muted">
        {MACROS.map((macro) => (
          <li key={macro.key} className="flex items-center gap-2"><span aria-hidden className="h-0.5 w-4 rounded" style={{ background: macro.color }} />{macro.label}</li>
        ))}
      </ul>
      <Frame label="Line chart of protein, carbs and fat in grams. The same numbers are in the table below.">
        <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
          {grid}
          <XAxis dataKey="label" {...axis} minTickGap={16} />
          <YAxis {...axis} width={48} unit="g" />
          <Tooltip
            cursor={{ stroke: "var(--muted)" }}
            content={({ active, payload }) => {
              const point = payload?.[0]?.payload as Point | undefined;
              return active && point?.protein !== undefined ? (
                <Tip title={point.title} rows={MACROS.map((macro) => ({ name: macro.label, value: `${grams(point[macro.key] ?? 0)}g`, color: macro.color }))} />
              ) : null;
            }}
          />
          {MACROS.map((macro) => (
            <Line key={macro.key} dataKey={macro.key} stroke={macro.color} strokeWidth={2} connectNulls isAnimationActive={false}
              dot={data.length <= 31 ? { r: 3, fill: macro.color, strokeWidth: 0 } : false} activeDot={{ r: 5, stroke: "var(--card)", strokeWidth: 2 }} />
          ))}
        </LineChart>
      </Frame>
    </>
  );
}

export type WeightPoint = { time: number; title: string; weight: number };

/** Uses a true time scale, so gaps between weigh-ins look like gaps. */
export function WeightChart({ data, formatTime }: { data: WeightPoint[]; formatTime: (time: number) => string }) {
  return (
    <Frame label="Line chart of body weight over time. The same records are listed below." height={280}>
      <LineChart data={data} margin={{ top: 8, right: 16, bottom: 0, left: 0 }}>
        {grid}
        <XAxis dataKey="time" type="number" scale="time" domain={["dataMin", "dataMax"]} tickFormatter={formatTime} {...axis} minTickGap={32} />
        <YAxis {...axis} width={56} unit=" kg" domain={[(min: number) => Math.floor(min - 1), (max: number) => Math.ceil(max + 1)]} allowDecimals={false} />
        <Tooltip
          cursor={{ stroke: "var(--muted)" }}
          content={({ active, payload }) => {
            const point = payload?.[0]?.payload as WeightPoint | undefined;
            return active && point ? <Tip title={point.title} rows={[{ name: "Weight", value: `${grams(point.weight)} kg` }]} /> : null;
          }}
        />
        <Line dataKey="weight" stroke="var(--calories)" strokeWidth={2} isAnimationActive={false} dot={data.length <= 60 ? { r: 4, fill: "var(--calories)", stroke: "var(--card)", strokeWidth: 2 } : false} activeDot={{ r: 6, stroke: "var(--card)", strokeWidth: 2 }} />
      </LineChart>
    </Frame>
  );
}

export function MacroSplit({ totals }: { totals: Totals }) {
  const shares = macroShares(totals);
  return (
    <div>
      <div aria-hidden className="flex h-5 gap-0.5 overflow-hidden rounded-md">
        {shares.filter((share) => share.percent > 0).map((share) => <div key={share.key} style={{ width: `${share.percent}%`, background: share.color }} />)}
      </div>
      <ul className="mt-4 space-y-2 text-sm">
        {shares.map((share) => (
          <li key={share.key} className="flex items-center gap-2">
            <span aria-hidden className="size-2.5 rounded-full" style={{ background: share.color }} />
            {share.label}
            <span className="ml-auto text-muted">{grams(totals[share.key])}g</span>
            <span className="figure w-12 text-right font-semibold">{Math.round(share.percent)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Ranked horizontal bars with every value written out. */
export function BarList({ rows }: { rows: { name: string; value: number; text: string; note?: string }[] }) {
  const highest = Math.max(...rows.map((row) => row.value), 1);
  return (
    <ul className="space-y-3">
      {rows.map((row) => (
        <li key={row.name}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="min-w-0 break-words">{row.name}{row.note && <span className="ml-2 text-xs text-muted">{row.note}</span>}</span>
            <span className="figure shrink-0 font-semibold">{row.text}</span>
          </div>
          <div aria-hidden className="mt-1.5 h-2 rounded-r bg-sunken"><div className="h-full rounded-r bg-calories" style={{ width: `${(row.value / highest) * 100}%` }} /></div>
        </li>
      ))}
    </ul>
  );
}

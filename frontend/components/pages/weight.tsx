"use client";
import { Pencil, Plus, Scale, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { WeightChart, type WeightPoint } from "@/components/charts/charts";
import { WeightDialog } from "@/components/meals/weight-dialog";
import { Button, IconButton } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Card, CardTitle, EmptyState, Loaded, PageHeader, Segmented } from "@/components/ui/surface";
import { useSave, useWeights } from "@/hooks/use-data";
import { weightService } from "@/services";
import type { WeightRecord } from "@/types";
import { formatMedium, formatMonth, formatMonthShort, formatShort, toISO } from "@/utils/dates";
import { amount } from "@/utils/format";

type View = "all" | "monthly";
const timeOf = (iso: string) => new Date(`${iso}T12:00:00`).getTime();

function chartPoints(records: WeightRecord[], view: View): WeightPoint[] {
  if (view === "all") return records.map((r) => ({ time: timeOf(r.recordedAt), title: formatMedium(r.recordedAt), weight: r.weight }));
  const months = new Map<string, number[]>();
  for (const { recordedAt, weight } of records) months.set(recordedAt.slice(0, 7), [...(months.get(recordedAt.slice(0, 7)) ?? []), weight]);
  return [...months].map(([month, weights]) => ({
    time: timeOf(`${month}-01`),
    title: `${formatMonth(month)} average`,
    weight: weights.reduce((sum, weight) => sum + weight, 0) / weights.length,
  }));
}

const Stat = ({ label, value, note }: { label: string; value: string; note?: string }) => (
  <Card>
    <p className="text-sm text-muted">{label}</p>
    <p className="figure mt-1 text-2xl font-semibold">{value}</p>
    {note && <p className="mt-1 text-xs text-muted">{note}</p>}
  </Card>
);

export function WeightPage() {
  const weights = useWeights();
  const remove = useSave((id: string) => weightService.remove(id));
  const [view, setView] = useState<View>("all");
  const [open, setOpen] = useState<{ type: "add" } | { type: "edit" | "delete"; record: WeightRecord } | null>(null);
  const close = () => setOpen(null);
  return (
    <>
      <PageHeader title="Weight tracking" note="Watch the trend, not the day-to-day changes.">
        <Button onClick={() => setOpen({ type: "add" })}><Plus aria-hidden className="size-4" />Add weight</Button>
      </PageHeader>
      <Loaded query={weights} skeleton="h-96">
        {({ records, starting, current, difference }) => {
          if (!starting || !current) {
            return (
              <Card>
                <EmptyState icon={Scale} title="No weight recorded yet" action={<Button onClick={() => setOpen({ type: "add" })}>Record your weight</Button>}>
                  Your first entry becomes your starting weight.
                </EmptyState>
              </Card>
            );
          }
          const points = chartPoints(records, view);
          const change = difference ?? 0;
          return (
            <div className="space-y-5">
              <div className="grid gap-3 sm:grid-cols-3 sm:gap-5">
                <Stat label="Starting weight" value={`${amount(starting.weight)} kg`} note={formatMedium(starting.recordedAt)} />
                <Stat label="Current weight" value={`${amount(current.weight)} kg`} note={formatMedium(current.recordedAt)} />
                <Stat label="Difference" value={`${change > 0 ? "+" : change < 0 ? "−" : ""}${amount(Math.abs(change))} kg`} note="Current minus starting" />
              </div>
              <Card>
                <CardTitle action={<Segmented label="Chart view" value={view} onChange={setView} options={[{ value: "all", label: "Every entry" }, { value: "monthly", label: "Monthly average" }]} />}>Trend</CardTitle>
                {points.length > 1 ? (
                  <WeightChart data={points} formatTime={(time) => (view === "monthly" ? formatMonthShort : formatShort)(toISO(new Date(time)))} />
                ) : (
                  <p className="py-10 text-center text-sm text-muted">{view === "all" ? "Add one more entry to see your trend." : "Record your weight in a second month to compare months."}</p>
                )}
              </Card>
              <Card>
                <CardTitle>History</CardTitle>
                <ul className="divide-y divide-border">
                  {[...records].reverse().map((record) => (
                    <li key={record.id} className="flex items-center justify-between gap-3 py-2">
                      <div className="min-w-0">
                        <p><b className="figure font-semibold">{amount(record.weight)} kg</b><span className="ml-3 text-sm text-muted">{formatMedium(record.recordedAt)}</span></p>
                        {record.notes && <p className="text-sm break-words text-muted">{record.notes}</p>}
                      </div>
                      <div className="flex shrink-0">
                        <IconButton label={`Edit weight from ${formatMedium(record.recordedAt)}`} onClick={() => setOpen({ type: "edit", record })}><Pencil /></IconButton>
                        <IconButton label={`Delete weight from ${formatMedium(record.recordedAt)}`} danger onClick={() => setOpen({ type: "delete", record })}><Trash2 /></IconButton>
                      </div>
                    </li>
                  ))}
                </ul>
              </Card>
            </div>
          );
        }}
      </Loaded>
      {open?.type === "add" && <WeightDialog onClose={close} />}
      {open?.type === "edit" && <WeightDialog record={open.record} onClose={close} />}
      {open?.type === "delete" && (
        <ConfirmDialog
          title="Delete this weight?"
          message={`${amount(open.record.weight)} kg from ${formatMedium(open.record.recordedAt)} will be permanently deleted.`}
          onConfirm={async () => {
            await remove.mutateAsync(open.record.id);
            toast.success("Weight deleted");
          }}
          onClose={close}
        />
      )}
    </>
  );
}

import { CloudOff, type LucideIcon } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { errorMessage } from "@/lib/api";
import { cx } from "@/utils/format";
import { Button } from "./button";

export const Card = ({ className, ...props }: ComponentProps<"section">) => (
  <section className={cx("min-w-0 rounded-3xl border border-border/70 bg-card p-5 shadow-card", className)} {...props} />
);

export function CardTitle({ children, note, action }: { children: ReactNode; note?: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
      <div className="min-w-0">
        <h2 className="font-display text-lg leading-tight font-semibold">{children}</h2>
        {note && <p className="mt-1 text-sm text-muted">{note}</p>}
      </div>
      {action}
    </div>
  );
}

export function PageHeader({ title, note, children }: { title: string; note?: ReactNode; children?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="font-display text-3xl font-semibold tracking-tight">{title}</h1>
        {note && <p className="mt-1 text-muted">{note}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </header>
  );
}

export function EmptyState({ icon: Icon, title, children, action }: { icon: LucideIcon; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-4 py-10 text-center">
      <span className="mb-3 rounded-2xl bg-soft p-3 text-on-soft"><Icon aria-hidden className="size-6" /></span>
      <h3 className="font-medium">{title}</h3>
      {children && <p className="mt-1 max-w-sm text-sm text-muted">{children}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export const Skeleton = ({ className }: { className?: string }) => (
  <div aria-hidden className={cx("animate-pulse rounded-3xl bg-sunken", className)} />
);

export function ErrorState({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  return (
    <EmptyState icon={CloudOff} title="This couldn't be loaded" action={<Button variant="secondary" onClick={onRetry}>Try again</Button>}>
      {errorMessage(error)}
    </EmptyState>
  );
}

type Query<T> = { data: T | undefined; error: unknown; refetch: () => unknown };

/** Shows a placeholder, an error with a retry button, or the loaded content. */
export function Loaded<T>({ query, skeleton = "h-48", children }: { query: Query<T>; skeleton?: string; children: (data: T) => ReactNode }) {
  if (query.data !== undefined) return children(query.data);
  if (query.error) return <Card><ErrorState error={query.error} onRetry={() => void query.refetch()} /></Card>;
  return <Skeleton className={skeleton} />;
}

export function Segmented<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { value: T; label: ReactNode }[]; onChange: (value: T) => void }) {
  return (
    <div role="group" aria-label={label} className="flex w-fit max-w-full gap-1 overflow-x-auto rounded-xl bg-sunken p-1">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className={cx(
            "flex min-h-9 items-center gap-1.5 rounded-lg px-3 text-sm whitespace-nowrap transition-colors sm:min-h-8",
            value === option.value ? "bg-card font-medium shadow-sm" : "text-muted hover:text-foreground",
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

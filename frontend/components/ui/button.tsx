import { LoaderCircle } from "lucide-react";
import Link from "next/link";
import type { ComponentProps } from "react";
import { cx } from "@/utils/format";

const variants = {
  primary: "bg-primary text-on-primary hover:bg-primary-hover",
  secondary: "border border-border bg-card hover:bg-sunken",
  soft: "bg-soft text-on-soft hover:brightness-95 dark:hover:brightness-110",
  ghost: "text-muted hover:bg-sunken hover:text-foreground",
  danger: "bg-danger text-card hover:brightness-90",
};
type Variant = keyof typeof variants;

const base =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-medium transition-colors disabled:opacity-60 sm:min-h-10";

export function Button({ variant = "primary", loading, className, children, disabled, type = "button", ...props }: ComponentProps<"button"> & { variant?: Variant; loading?: boolean }) {
  return (
    <button type={type} disabled={disabled || loading} className={cx(base, variants[variant], className)} {...props}>
      {loading && <LoaderCircle aria-hidden className="size-4 animate-spin" />}
      {children}
    </button>
  );
}

export function LinkButton({ variant = "primary", className, ...props }: ComponentProps<typeof Link> & { variant?: Variant }) {
  return <Link className={cx(base, variants[variant], className)} {...props} />;
}

export function IconButton({ label, danger, className, ...props }: ComponentProps<"button"> & { label: string; danger?: boolean }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cx(
        "inline-flex size-10 shrink-0 items-center justify-center rounded-lg text-muted transition-colors disabled:opacity-40 sm:size-9 [&_svg]:size-4",
        danger ? "hover:bg-danger-soft hover:text-danger" : "hover:bg-sunken hover:text-foreground",
        className,
      )}
      {...props}
    />
  );
}

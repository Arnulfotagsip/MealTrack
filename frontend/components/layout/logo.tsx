import { cx } from "@/utils/format";

export function Logo({ compact, className }: { compact?: boolean; className?: string }) {
  return (
    <span className={cx("flex items-center gap-2.5", className)}>
      <svg viewBox="0 0 32 32" aria-hidden className="size-8 shrink-0">
        <rect width="32" height="32" rx="10" fill="var(--primary)" />
        <circle cx="16" cy="16" r="8.5" fill="none" stroke="var(--on-primary)" strokeOpacity=".35" strokeWidth="3" />
        <path d="M16 7.5a8.5 8.5 0 1 1-7.4 12.7" fill="none" stroke="var(--on-primary)" strokeWidth="3" strokeLinecap="round" />
      </svg>
      <span className={cx("font-display text-xl font-semibold tracking-tight", compact && "sr-only")}>MealTrack</span>
    </span>
  );
}

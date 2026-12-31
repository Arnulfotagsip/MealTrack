"use client";
import { CircleAlert } from "lucide-react";
import { useId, type ComponentProps, type ReactNode } from "react";
import { cx } from "@/utils/format";

const control =
  "w-full min-w-0 rounded-xl border border-border bg-card px-3 text-base text-foreground placeholder:text-muted/70 aria-invalid:border-danger sm:text-sm";

type FieldProps = { label: string; error?: string; hint?: ReactNode; className?: string };

function Field({ id, label, error, hint, className, children }: FieldProps & { id: string; children: ReactNode }) {
  return (
    <div className={cx("min-w-0", className)}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-note`} className="mt-1 text-xs text-danger">{error}</p>
      ) : (
        hint && <p id={`${id}-note`} className="mt-1 text-xs text-muted">{hint}</p>
      )}
    </div>
  );
}

const describe = (id: string, { error, hint }: FieldProps) => ({
  id,
  "aria-invalid": error ? true : undefined,
  "aria-describedby": error || hint ? `${id}-note` : undefined,
});

export function TextField({ label, error, hint, className, ...props }: FieldProps & Omit<ComponentProps<"input">, "className">) {
  const id = useId();
  const field = { label, error, hint, className };
  return (
    <Field id={id} {...field}>
      <input className={cx(control, "h-11 sm:h-10")} {...describe(id, field)} {...props} />
    </Field>
  );
}

export const NumberField = (props: ComponentProps<typeof TextField>) => (
  <TextField type="number" inputMode="decimal" step="any" min={0} {...props} />
);

export function TextArea({ label, error, hint, className, ...props }: FieldProps & Omit<ComponentProps<"textarea">, "className">) {
  const id = useId();
  const field = { label, error, hint, className };
  return (
    <Field id={id} {...field}>
      <textarea rows={2} className={cx(control, "py-2.5")} {...describe(id, field)} {...props} />
    </Field>
  );
}

export function SelectField({ label, error, hint, className, children, ...props }: FieldProps & Omit<ComponentProps<"select">, "className">) {
  const id = useId();
  const field = { label, error, hint, className };
  return (
    <Field id={id} {...field}>
      <select className={cx(control, "h-11 sm:h-10")} {...describe(id, field)} {...props}>
        {children}
      </select>
    </Field>
  );
}

export function FormError({ children }: { children?: ReactNode }) {
  if (!children) return null;
  return (
    <p role="alert" className="flex items-start gap-2 rounded-xl bg-danger-soft px-3 py-2.5 text-sm text-danger">
      <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
      <span>{children}</span>
    </p>
  );
}

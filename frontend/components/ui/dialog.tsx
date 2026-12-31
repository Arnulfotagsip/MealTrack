"use client";
import { X } from "lucide-react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { errorMessage } from "@/lib/api";
import { cx } from "@/utils/format";
import { Button, IconButton } from "./button";
import { FormError } from "./form";

/** Render it only while open, so each opening starts with fresh form state. */
export function Dialog({ title, onClose, wide, children }: { title: string; onClose: () => void; wide?: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        event.stopPropagation();
        onClose();
      }}
      className={cx(
        "mx-auto mt-auto mb-0 max-h-[94dvh] w-full max-w-none flex-col overflow-hidden rounded-t-3xl bg-card text-foreground shadow-2xl open:flex sm:my-auto sm:max-h-[90dvh] sm:rounded-3xl",
        wide ? "sm:max-w-3xl" : "sm:max-w-md",
      )}
    >
      <header className="flex items-center justify-between gap-4 border-b border-border py-3 pr-3 pl-5">
        <h2 id={titleId} className="font-display text-lg font-semibold">{title}</h2>
        <IconButton label="Close" onClick={onClose}><X /></IconButton>
      </header>
      {children}
    </dialog>
  );
}

export const DialogBody = ({ children }: { children: ReactNode }) => (
  <div className="flex-1 space-y-4 overflow-y-auto overscroll-contain p-5">{children}</div>
);
export const DialogFooter = ({ children }: { children: ReactNode }) => (
  <footer className="flex flex-wrap items-center justify-end gap-2 border-t border-border bg-card px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
    {children}
  </footer>
);

export function ConfirmDialog({ title, message, action = "Delete", onConfirm, onClose }: { title: string; message: ReactNode; action?: string; onConfirm: () => Promise<unknown>; onClose: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  async function confirm() {
    setBusy(true);
    setError(undefined);
    try {
      await onConfirm();
      onClose();
    } catch (reason) {
      setError(errorMessage(reason));
      setBusy(false);
    }
  }
  return (
    <Dialog title={title} onClose={onClose}>
      <DialogBody>
        <p className="text-sm text-muted">{message}</p>
        <FormError>{error}</FormError>
      </DialogBody>
      <DialogFooter>
        <Button variant="secondary" onClick={onClose}>Cancel</Button>
        <Button variant="danger" loading={busy} onClick={confirm}>{action}</Button>
      </DialogFooter>
    </Dialog>
  );
}

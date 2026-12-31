"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogFooter } from "@/components/ui/dialog";
import { FormError, TextField } from "@/components/ui/form";
import { errorMessage } from "@/lib/api";
import { categorySchema } from "@/utils/schemas";

export function CategoryDialog({ name = "", onSave, onClose }: { name?: string; onSave: (input: { name: string }) => Promise<unknown>; onClose: () => void }) {
  const [error, setError] = useState<string>();
  const { register, handleSubmit, formState } = useForm({ resolver: zodResolver(categorySchema), defaultValues: { name } });
  const submit = handleSubmit(async (input) => {
    setError(undefined);
    try {
      await onSave(input);
      onClose();
    } catch (reason) {
      setError(errorMessage(reason));
    }
  });
  return (
    <Dialog title={name ? "Rename category" : "New category"} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <DialogBody>
          <TextField label="Category name" placeholder="e.g. Pre-workout" autoFocus error={formState.errors.name?.message} {...register("name")} />
          <FormError>{error}</FormError>
        </DialogBody>
        <DialogFooter>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={formState.isSubmitting}>Save category</Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
}

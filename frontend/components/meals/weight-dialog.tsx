"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogFooter } from "@/components/ui/dialog";
import { FormError, NumberField, TextArea, TextField } from "@/components/ui/form";
import { useSave } from "@/hooks/use-data";
import { useToday } from "@/hooks/use-today";
import { errorMessage } from "@/lib/api";
import { weightService } from "@/services";
import type { WeightInput, WeightRecord } from "@/types";
import { weightSchema } from "@/utils/schemas";

export function WeightDialog({ record, onClose }: { record?: WeightRecord; onClose: () => void }) {
  const today = useToday();
  const [error, setError] = useState<string>();
  const save = useSave((input: WeightInput) => weightService.save(input, record?.id));
  const { register, handleSubmit, formState } = useForm<z.input<typeof weightSchema>, unknown, WeightInput>({
    resolver: zodResolver(weightSchema),
    defaultValues: { weight: record ? String(record.weight) : "", recordedAt: record?.recordedAt ?? today, notes: record?.notes ?? "" },
  });
  const { errors, isSubmitting } = formState;
  const submit = handleSubmit(async (input) => {
    setError(undefined);
    try {
      await save.mutateAsync(input);
      toast.success(record ? "Weight updated" : "Weight saved");
      onClose();
    } catch (reason) {
      setError(errorMessage(reason));
    }
  });
  return (
    <Dialog title={record ? "Edit weight" : "Update weight"} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <DialogBody>
          <NumberField label="Weight (kg)" autoFocus error={errors.weight?.message} {...register("weight")} />
          <TextField label="Date" type="date" error={errors.recordedAt?.message} {...register("recordedAt")} />
          <TextArea label="Notes (optional)" error={errors.notes?.message} {...register("notes")} />
          <FormError>{error}</FormError>
        </DialogBody>
        <DialogFooter>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={isSubmitting}>Save weight</Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
}

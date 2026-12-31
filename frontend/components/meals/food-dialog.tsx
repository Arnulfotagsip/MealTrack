"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogFooter } from "@/components/ui/dialog";
import { FormError } from "@/components/ui/form";
import { useSave } from "@/hooks/use-data";
import { errorMessage } from "@/lib/api";
import { foodService } from "@/services";
import type { Food, FoodInput } from "@/types";
import { foodSchema } from "@/utils/schemas";
import { FoodFields } from "./food-fields";

export function FoodDialog({ food, onClose }: { food?: Food; onClose: () => void }) {
  const [error, setError] = useState<string>();
  const save = useSave((input: FoodInput) => foodService.save(input, food?.id));
  const text = (value?: number) => (value === undefined ? "" : String(value));
  const { register, handleSubmit, formState } = useForm<z.input<typeof foodSchema>, unknown, FoodInput>({
    resolver: zodResolver(foodSchema),
    defaultValues: {
      foodName: food?.foodName ?? "",
      servingSize: food?.servingSize ?? "",
      calories: text(food?.calories),
      protein: text(food?.protein),
      carbohydrates: text(food?.carbohydrates),
      fat: text(food?.fat),
    },
  });
  const submit = handleSubmit(async (input) => {
    setError(undefined);
    try {
      await save.mutateAsync(input);
      toast.success(food ? "Food updated" : "Food saved to your library");
      onClose();
    } catch (reason) {
      setError(errorMessage(reason));
    }
  });
  return (
    <Dialog title={food ? "Edit food" : "Add food"} onClose={onClose}>
      <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
        <DialogBody>
          <p className="text-sm text-muted">
            Enter the nutrition for one serving.{food && " Meals you've already recorded won't change."}
          </p>
          <div className="grid grid-cols-6 gap-3">
            <FoodFields register={register} error={(name) => formState.errors[name]?.message} />
          </div>
          <FormError>{error}</FormError>
        </DialogBody>
        <DialogFooter>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={formState.isSubmitting}>Save food</Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
}

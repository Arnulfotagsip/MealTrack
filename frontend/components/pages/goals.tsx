"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import type { z } from "zod";
import { ProgressBar } from "@/components/meals/nutrition";
import { Button } from "@/components/ui/button";
import { FormError, NumberField } from "@/components/ui/form";
import { Card, CardTitle, Loaded, PageHeader } from "@/components/ui/surface";
import { useDaily, useGoal, useSave } from "@/hooks/use-data";
import { useToday } from "@/hooks/use-today";
import { errorMessage } from "@/lib/api";
import { goalService } from "@/services";
import type { Goal, GoalInput } from "@/types";
import { kcal, MACROS } from "@/utils/format";
import { goalSchema } from "@/utils/schemas";

function GoalForm({ goal }: { goal: Goal | null }) {
  const [error, setError] = useState<string>();
  const save = useSave(goalService.save);
  const text = (value?: number) => (value === undefined ? "" : String(value));
  const { register, control, handleSubmit, formState } = useForm<z.input<typeof goalSchema>, unknown, GoalInput>({
    resolver: zodResolver(goalSchema),
    defaultValues: {
      dailyCalories: text(goal?.dailyCalories),
      dailyProtein: text(goal?.dailyProtein),
      dailyCarbohydrates: text(goal?.dailyCarbohydrates),
      dailyFat: text(goal?.dailyFat),
    },
  });
  const { errors, isSubmitting } = formState;
  const [protein, carbs, fat] = useWatch({ control, name: ["dailyProtein", "dailyCarbohydrates", "dailyFat"] }).map((value) => Number(value) || 0);
  const macroCalories = protein * 4 + carbs * 4 + fat * 9;
  const submit = handleSubmit(async (input) => {
    setError(undefined);
    try {
      await save.mutateAsync(input);
      toast.success("Goals saved");
    } catch (reason) {
      setError(errorMessage(reason));
    }
  });
  return (
    <Card>
      <CardTitle note="Changing goals never changes meals you've already recorded.">Daily targets</CardTitle>
      <form onSubmit={submit} noValidate className="space-y-4">
        <NumberField label="Calories (kcal)" placeholder="2000" error={errors.dailyCalories?.message} {...register("dailyCalories")} />
        <div className="grid gap-4 sm:grid-cols-3">
          <NumberField label="Protein (g)" placeholder="130" error={errors.dailyProtein?.message} {...register("dailyProtein")} />
          <NumberField label="Carbs (g)" placeholder="220" error={errors.dailyCarbohydrates?.message} {...register("dailyCarbohydrates")} />
          <NumberField label="Fat (g)" placeholder="65" error={errors.dailyFat?.message} {...register("dailyFat")} />
        </div>
        {macroCalories > 0 && <p className="text-sm text-muted">These macros add up to about {kcal(macroCalories)} kcal.</p>}
        <FormError>{error}</FormError>
        <Button type="submit" loading={isSubmitting}>Save goals</Button>
      </form>
    </Card>
  );
}

export function GoalsPage() {
  const today = useToday();
  const daily = useDaily(today);
  return (
    <>
      <PageHeader title="Nutrition goals" note="Set what you're aiming for each day." />
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <Loaded query={useGoal()} skeleton="h-72">{(goal) => <GoalForm goal={goal} />}</Loaded>
        <Loaded query={daily} skeleton="h-72">
          {(day) => (
            <Card>
              <CardTitle>Today so far</CardTitle>
              <div className="space-y-4">
                <ProgressBar label="Calories" value={day.calories} goal={day.goal?.calories ?? null} unit="kcal" color="var(--calories)" />
                {MACROS.map((macro) => <ProgressBar key={macro.key} label={macro.label} value={day[macro.key]} goal={day.goal?.[macro.key] ?? null} unit="g" color={macro.color} />)}
                {!day.goal && <p className="text-sm text-muted">Save your targets to see how much you have left.</p>}
              </div>
            </Card>
          )}
        </Loaded>
      </div>
    </>
  );
}

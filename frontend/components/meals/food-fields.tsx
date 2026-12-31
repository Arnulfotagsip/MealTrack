import type { ComponentProps } from "react";
import { NumberField, TextField } from "@/components/ui/form";

type Name = "foodName" | "servingSize" | "calories" | "protein" | "carbohydrates" | "fat";
type InputProps = Omit<ComponentProps<"input">, "className">;

/** The fields every food has, shared by the meal form and the food library. */
export function FoodFields({ register, error }: { register: (name: Name) => InputProps; error: (name: Name) => string | undefined }) {
  return (
    <>
      <TextField className="col-span-6 sm:col-span-3" label="Food name" placeholder="e.g. Chicken adobo" error={error("foodName")} {...register("foodName")} />
      <TextField className="col-span-6 sm:col-span-3" label="Serving size" placeholder="e.g. 1 cup, 100 g" error={error("servingSize")} {...register("servingSize")} />
      <NumberField className="col-span-3" label="Calories (kcal)" error={error("calories")} {...register("calories")} />
      <NumberField className="col-span-3" label="Protein (g)" placeholder="0" error={error("protein")} {...register("protein")} />
      <NumberField className="col-span-3" label="Carbs (g)" placeholder="0" error={error("carbohydrates")} {...register("carbohydrates")} />
      <NumberField className="col-span-3" label="Fat (g)" placeholder="0" error={error("fat")} {...register("fat")} />
    </>
  );
}

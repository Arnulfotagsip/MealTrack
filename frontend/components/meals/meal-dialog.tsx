"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useFieldArray, useForm, useWatch, type Control } from "react-hook-form";
import { toast } from "sonner";
import type { z } from "zod";
import { Button, IconButton } from "@/components/ui/button";
import { Dialog, DialogBody, DialogFooter } from "@/components/ui/dialog";
import { FormError, NumberField, SelectField, TextArea, TextField } from "@/components/ui/form";
import { useCategories, useSave } from "@/hooks/use-data";
import { errorMessage } from "@/lib/api";
import { categoryService, mealService } from "@/services";
import type { Category, Food, Meal, MealInput, Nutrient, Totals } from "@/types";
import { mealSchema } from "@/utils/schemas";
import { ErrorState, Skeleton } from "../ui/surface";
import { CategoryDialog } from "./category-dialog";
import { FoodFields } from "./food-fields";
import { FoodPicker } from "./food-picker";
import { NutritionLine } from "./nutrition";

type Values = z.input<typeof mealSchema>;
type ItemValues = Values["foodItems"][number];

const blankItem: ItemValues = { foodName: "", servingSize: "1 serving", quantity: "1", calories: "", protein: "", carbohydrates: "", fat: "", saveToLibrary: false };
const toItem = (food: Food, quantity = 1): ItemValues => ({
  foodName: food.foodName,
  servingSize: food.servingSize,
  quantity: String(quantity),
  calories: String(food.calories),
  protein: String(food.protein),
  carbohydrates: String(food.carbohydrates),
  fat: String(food.fat),
  saveToLibrary: false,
});

function sum(items: ItemValues[]): Totals {
  const total = (key: Nutrient) => items.reduce((all, item) => all + (Number(item[key]) || 0) * (Number(item.quantity) || 0), 0);
  return { calories: total("calories"), protein: total("protein"), carbohydrates: total("carbohydrates"), fat: total("fat") };
}
function LiveTotals({ control }: { control: Control<Values, unknown, MealInput> }) {
  return <NutritionLine totals={sum(useWatch({ control, name: "foodItems" }))} className="mr-auto" />;
}
function ItemTotals({ control, index }: { control: Control<Values, unknown, MealInput>; index: number }) {
  const item = useWatch({ control, name: `foodItems.${index}` });
  return item ? <NutritionLine totals={sum([item])} /> : null;
}

type Props = { meal?: Meal; date: string; categoryId?: string; onClose: () => void };

export function MealDialog(props: Props) {
  const categories = useCategories();
  const title = props.meal ? "Edit meal" : "Add meal";
  if (categories.data) return <MealForm {...props} title={title} categories={categories.data} />;
  return (
    <Dialog title={title} onClose={props.onClose} wide>
      <DialogBody>
        {categories.error ? <ErrorState error={categories.error} onRetry={() => void categories.refetch()} /> : <Skeleton className="h-72" />}
      </DialogBody>
    </Dialog>
  );
}

function MealForm({ meal, date, categoryId, onClose, title, categories }: Props & { title: string; categories: Category[] }) {
  const [addingCategory, setAddingCategory] = useState(false);
  const [createdId, setCreatedId] = useState<string>();
  const [error, setError] = useState<string>();
  const save = useSave((input: MealInput) => mealService.save(input, meal?.id));
  const saveCategory = useSave((input: { name: string }) => categoryService.save(input));
  const { register, control, handleSubmit, formState, getValues, setValue } = useForm<Values, unknown, MealInput>({
    resolver: zodResolver(mealSchema),
    defaultValues: {
      title: meal?.title ?? "",
      mealCategoryId: meal?.category.id ?? categoryId ?? categories[0]?.id ?? "",
      mealDate: meal?.mealDate ?? date,
      notes: meal?.notes ?? "",
      foodItems: meal ? meal.foodItems.map((item) => toItem(item, item.quantity)) : [blankItem],
    },
  });
  const { fields, append, remove, update } = useFieldArray({ control, name: "foodItems" });
  const { errors } = formState;

  // A new category can only be selected once its option is on the page.
  const createdReady = categories.some((category) => category.id === createdId);
  useEffect(() => {
    if (createdId && createdReady) setValue("mealCategoryId", createdId, { shouldValidate: true });
  }, [createdId, createdReady, setValue]);

  function pick(food: Food) {
    const last = fields.length - 1;
    // Fill the empty starter row instead of leaving it behind.
    if (last >= 0 && !getValues(`foodItems.${last}.foodName`).trim()) update(last, toItem(food));
    else append(toItem(food), { shouldFocus: false });
  }

  const submit = handleSubmit(async (input) => {
    setError(undefined);
    try {
      await save.mutateAsync(input);
      toast.success(meal ? "Meal updated" : "Meal saved");
      onClose();
    } catch (reason) {
      setError(errorMessage(reason));
    }
  });

  return (
    <>
      <Dialog title={title} onClose={onClose} wide>
        <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
          <DialogBody>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <SelectField label="Category" error={errors.mealCategoryId?.message} {...register("mealCategoryId")}>
                  {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
                </SelectField>
                <button type="button" onClick={() => setAddingCategory(true)} className="mt-1.5 py-1 text-sm font-medium text-primary hover:underline">New category</button>
              </div>
              <TextField label="Date eaten" type="date" error={errors.mealDate?.message} {...register("mealDate")} />
              <TextField label="Meal name (optional)" placeholder="e.g. Sunday lunch" error={errors.title?.message} {...register("title")} />
              <TextArea label="Notes (optional)" rows={1} error={errors.notes?.message} {...register("notes")} />
            </div>

            <FoodPicker onPick={pick} />

            <div>
              <h3 className="font-display font-semibold">Foods</h3>
              <p className="text-sm text-muted">Enter nutrition for one serving. The quantity multiplies it for you.</p>
            </div>
            <ul className="space-y-4">
              {fields.map((field, index) => (
                <li key={field.id} className="rounded-2xl border border-border p-4">
                  <div className="grid grid-cols-6 gap-3 sm:grid-cols-12">
                    <FoodFields register={(name) => register(`foodItems.${index}.${name}`)} error={(name) => errors.foodItems?.[index]?.[name]?.message} />
                    <NumberField className="col-span-6 sm:col-span-3" label="Quantity (servings)" error={errors.foodItems?.[index]?.quantity?.message} {...register(`foodItems.${index}.quantity`)} />
                  </div>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                    <ItemTotals control={control} index={index} />
                    <div className="flex items-center gap-2">
                      <label className="flex min-h-10 cursor-pointer items-center gap-2 text-sm">
                        <input type="checkbox" className="size-4 accent-[var(--primary)]" {...register(`foodItems.${index}.saveToLibrary`)} />
                        Save to food library
                      </label>
                      <IconButton label={`Remove food ${index + 1}`} danger disabled={fields.length === 1} onClick={() => remove(index)}><Trash2 /></IconButton>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <Button variant="secondary" onClick={() => append(blankItem)}><Plus aria-hidden className="size-4" />Add another food</Button>
            <FormError>{error ?? errors.foodItems?.root?.message}</FormError>
          </DialogBody>
          <DialogFooter>
            <LiveTotals control={control} />
            <Button variant="secondary" onClick={onClose}>Cancel</Button>
            <Button type="submit" loading={formState.isSubmitting}>{meal ? "Save changes" : "Save meal"}</Button>
          </DialogFooter>
        </form>
      </Dialog>
      {addingCategory && (
        <CategoryDialog
          onSave={async (input) => {
            setCreatedId((await saveCategory.mutateAsync(input)).id);
          }}
          onClose={() => setAddingCategory(false)}
        />
      )}
    </>
  );
}

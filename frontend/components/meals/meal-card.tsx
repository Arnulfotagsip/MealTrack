"use client";
import { Copy, Pencil, Trash2, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button, IconButton } from "@/components/ui/button";
import { ConfirmDialog, Dialog, DialogBody, DialogFooter } from "@/components/ui/dialog";
import { FormError, SelectField, TextField } from "@/components/ui/form";
import { useCategories, useSave } from "@/hooks/use-data";
import { useToday } from "@/hooks/use-today";
import { errorMessage } from "@/lib/api";
import { mealService } from "@/services";
import type { FoodItem, Meal } from "@/types";
import { formatMedium } from "@/utils/dates";
import { amount, kcal, plural } from "@/utils/format";
import { MealDialog } from "./meal-dialog";
import { NutritionLine } from "./nutrition";

function DuplicateDialog({ meal, onClose }: { meal: Meal; onClose: () => void }) {
  const today = useToday();
  const categories = useCategories();
  const [mealDate, setMealDate] = useState(today);
  const [mealCategoryId, setCategory] = useState(meal.category.id);
  const copy = useSave(() => mealService.duplicate(meal.id, { mealDate, mealCategoryId }));
  const submit = () =>
    copy.mutate(undefined, {
      onSuccess: () => {
        toast.success(`Meal copied to ${formatMedium(mealDate)}`);
        onClose();
      },
    });
  return (
    <Dialog title="Duplicate meal" onClose={onClose}>
      <DialogBody>
        <TextField label="Copy to date" type="date" value={mealDate} onChange={(event) => setMealDate(event.target.value)} />
        <SelectField label="Category" value={mealCategoryId} onChange={(event) => setCategory(event.target.value)}>
          {(categories.data ?? [meal.category]).map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
        </SelectField>
        <FormError>{copy.error && errorMessage(copy.error)}</FormError>
      </DialogBody>
      <DialogFooter>
        <Button variant="secondary" onClick={onClose}>Cancel</Button>
        <Button onClick={submit} loading={copy.isPending} disabled={!mealDate}>Duplicate</Button>
      </DialogFooter>
    </Dialog>
  );
}

export function MealCard({ meal, showCategory }: { meal: Meal; showCategory?: boolean }) {
  const [open, setOpen] = useState<"edit" | "copy" | "delete" | FoodItem | null>(null);
  const close = () => setOpen(null);
  const remove = useSave(() => mealService.remove(meal.id));
  const removeItem = useSave((id: string) => mealService.removeItem(id));
  const name = meal.title ?? meal.category.name;
  return (
    <article className="rounded-2xl border border-border bg-card p-4">
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0 pt-1">
          {(showCategory || meal.title) && (
            <h4 className="font-medium break-words">
              {name}
              {showCategory && meal.title && <span className="ml-2 text-sm font-normal text-muted">{meal.category.name}</span>}
            </h4>
          )}
          <NutritionLine totals={meal.totals} />
        </div>
        <div className="flex shrink-0">
          <IconButton label={`Edit ${name}`} onClick={() => setOpen("edit")}><Pencil /></IconButton>
          <IconButton label={`Duplicate ${name}`} onClick={() => setOpen("copy")}><Copy /></IconButton>
          <IconButton label={`Delete ${name}`} danger onClick={() => setOpen("delete")}><Trash2 /></IconButton>
        </div>
      </header>
      <ul className="mt-3 divide-y divide-border border-t border-border">
        {meal.foodItems.map((item) => (
          <li key={item.id} className="flex items-center justify-between gap-3 py-2">
            <div className="min-w-0 text-sm">
              <p className="break-words">{item.foodName}</p>
              <p className="text-xs text-muted">
                {amount(item.quantity)} × {item.servingSize} · P {amount(item.totals.protein)}g · C {amount(item.totals.carbohydrates)}g · F {amount(item.totals.fat)}g
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <span className="figure text-sm">{kcal(item.totals.calories)} kcal</span>
              {meal.foodItems.length > 1 && <IconButton label={`Remove ${item.foodName}`} danger onClick={() => setOpen(item)}><X /></IconButton>}
            </div>
          </li>
        ))}
      </ul>
      {meal.notes && <p className="border-t border-border pt-3 text-sm break-words whitespace-pre-line text-muted">{meal.notes}</p>}

      {open === "edit" && <MealDialog meal={meal} date={meal.mealDate} onClose={close} />}
      {open === "copy" && <DuplicateDialog meal={meal} onClose={close} />}
      {open === "delete" && (
        <ConfirmDialog
          title="Delete this meal?"
          message={`${name} on ${formatMedium(meal.mealDate)} and its ${plural(meal.foodItems.length, "food")} will be permanently deleted.`}
          onConfirm={async () => {
            await remove.mutateAsync(undefined);
            toast.success("Meal deleted");
          }}
          onClose={close}
        />
      )}
      {open !== null && typeof open === "object" && (
        <ConfirmDialog
          title="Remove this food?"
          action="Remove"
          message={`${open.foodName} will be permanently removed from this meal.`}
          onConfirm={async () => {
            await removeItem.mutateAsync(open.id);
            toast.success("Food removed");
          }}
          onClose={close}
        />
      )}
    </article>
  );
}

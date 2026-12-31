"use client";
import { Apple, Pencil, Plus, SearchX, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { FoodDialog } from "@/components/meals/food-dialog";
import { NutritionLine } from "@/components/meals/nutrition";
import { Button, IconButton } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { SelectField, TextField } from "@/components/ui/form";
import { Card, EmptyState, Loaded, PageHeader } from "@/components/ui/surface";
import { useFoods, useSave } from "@/hooks/use-data";
import { useDebounced } from "@/hooks/use-today";
import { foodService } from "@/services";
import type { Food } from "@/types";
import { macroShares, plural } from "@/utils/format";

type Filter = "all" | "protein" | "carbohydrates" | "fat" | "light";
const mainMacro = (food: Food) => macroShares(food).reduce((best, share) => (share.percent > best.percent ? share : best));
const matches = (food: Food, filter: Filter) => {
  if (filter === "all") return true;
  if (filter === "light") return food.calories <= 100;
  const main = mainMacro(food);
  return main.percent > 0 && main.key === filter;
};

export function FoodsPage() {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [open, setOpen] = useState<{ type: "add" } | { type: "edit" | "delete"; food: Food } | null>(null);
  const term = useDebounced(search.trim());
  const foods = useFoods(term);
  const remove = useSave((id: string) => foodService.remove(id));
  const close = () => setOpen(null);
  return (
    <>
      <PageHeader title="Food library" note="Save foods once, then add them to any meal in a tap.">
        <Button onClick={() => setOpen({ type: "add" })}><Plus aria-hidden className="size-4" />Add food</Button>
      </PageHeader>
      <div className="mb-5 grid gap-4 sm:grid-cols-[1fr_14rem]">
        <TextField label="Search" type="search" placeholder="Search saved foods" value={search} onChange={(event) => setSearch(event.target.value)} />
        <SelectField label="Show" value={filter} onChange={(event) => setFilter(event.target.value as Filter)}>
          <option value="all">All foods</option>
          <option value="protein">Mostly protein</option>
          <option value="carbohydrates">Mostly carbs</option>
          <option value="fat">Mostly fat</option>
          <option value="light">100 kcal or less</option>
        </SelectField>
      </div>
      <Loaded query={foods} skeleton="h-72">
        {(all) => {
          const list = all.filter((food) => matches(food, filter));
          if (!list.length) {
            return (
              <Card>
                {term || filter !== "all" ? (
                  <EmptyState icon={SearchX} title="No saved foods match" action={<Button variant="secondary" onClick={() => { setSearch(""); setFilter("all"); }}>Clear filters</Button>} />
                ) : (
                  <EmptyState icon={Apple} title="No saved foods yet" action={<Button onClick={() => setOpen({ type: "add" })}>Add your first food</Button>}>
                    You can also tick &ldquo;Save to food library&rdquo; while recording a meal.
                  </EmptyState>
                )}
              </Card>
            );
          }
          return (
            <>
              <p className="mb-3 text-sm text-muted">{plural(list.length, "food")}</p>
              <ul className="grid gap-3 md:grid-cols-2">
                {list.map((food) => (
                  <li key={food.id} className="flex items-start justify-between gap-3 rounded-2xl border border-border bg-card p-4">
                    <div className="min-w-0">
                      <h2 className="font-medium break-words">{food.foodName}</h2>
                      <p className="mb-2 text-sm text-muted">Per {food.servingSize}</p>
                      <NutritionLine totals={food} />
                    </div>
                    <div className="flex shrink-0">
                      <IconButton label={`Edit ${food.foodName}`} onClick={() => setOpen({ type: "edit", food })}><Pencil /></IconButton>
                      <IconButton label={`Delete ${food.foodName}`} danger onClick={() => setOpen({ type: "delete", food })}><Trash2 /></IconButton>
                    </div>
                  </li>
                ))}
              </ul>
            </>
          );
        }}
      </Loaded>
      {open?.type === "add" && <FoodDialog onClose={close} />}
      {open?.type === "edit" && <FoodDialog food={open.food} onClose={close} />}
      {open?.type === "delete" && (
        <ConfirmDialog
          title="Delete this food?"
          message={`${open.food.foodName} (${open.food.servingSize}) will be removed from your library. Meals you've already recorded won't change.`}
          onConfirm={async () => {
            await remove.mutateAsync(open.food.id);
            toast.success("Food deleted");
          }}
          onClose={close}
        />
      )}
    </>
  );
}

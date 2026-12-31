"use client";
import { Search } from "lucide-react";
import { useState } from "react";
import { TextField } from "@/components/ui/form";
import { useFoods } from "@/hooks/use-data";
import type { Food } from "@/types";
import { kcal } from "@/utils/format";

export function FoodPicker({ onPick }: { onPick: (food: Food) => void }) {
  const [search, setSearch] = useState("");
  const foods = useFoods();
  if (!foods.data?.length) return null;
  const term = search.trim().toLowerCase();
  const matches = foods.data.filter((food) => food.foodName.toLowerCase().includes(term));
  return (
    <div className="rounded-2xl bg-sunken p-4">
      <TextField
        label="Add from your food library"
        type="search"
        placeholder="Search saved foods"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        onKeyDown={(event) => event.key === "Enter" && event.preventDefault()}
      />
      <ul className="mt-3 flex max-h-32 flex-wrap gap-2 overflow-y-auto">
        {matches.map((food) => (
          <li key={food.id} className="max-w-full">
            <button type="button" onClick={() => onPick(food)} className="max-w-full rounded-lg border border-border bg-card px-3 py-2 text-left text-sm hover:border-primary">
              <span className="font-medium break-words">{food.foodName}</span>{" "}
              <span className="text-muted">{food.servingSize} · {kcal(food.calories)} kcal</span>
            </button>
          </li>
        ))}
        {!matches.length && (
          <li className="flex items-center gap-2 text-sm text-muted"><Search aria-hidden className="size-4" />No saved food matches. Enter it below instead.</li>
        )}
      </ul>
    </div>
  );
}

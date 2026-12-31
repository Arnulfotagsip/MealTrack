"use client";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError } from "@/lib/api";
import { authService, categoryService, foodService, goalService, mealService, nutritionService, weightService } from "@/services";
import type { HistoryFilter, User } from "@/types";

export const USER_KEY = ["me"];

/** `data` is null when signed out and undefined while loading. */
export const useUser = () =>
  useQuery({
    queryKey: USER_KEY,
    queryFn: () =>
      authService.me().catch((error: unknown) => {
        if (error instanceof ApiError && error.status === 401) return null;
        throw error;
      }),
    staleTime: Infinity,
  });

export const useMeals = (date: string) => useQuery({ queryKey: ["meals", date], queryFn: () => mealService.byDate(date) });
export const useHistory = (filter: HistoryFilter) =>
  useQuery({ queryKey: ["history", filter], queryFn: () => mealService.history(filter), placeholderData: keepPreviousData });
export const useFoods = (search = "") =>
  useQuery({ queryKey: ["foods", search], queryFn: () => foodService.list(search), placeholderData: keepPreviousData });
export const useCategories = () => useQuery({ queryKey: ["categories"], queryFn: categoryService.list });
export const useDaily = (date: string) => useQuery({ queryKey: ["daily", date], queryFn: () => nutritionService.daily(date) });
export const useWeekly = (date: string) => useQuery({ queryKey: ["weekly", date], queryFn: () => nutritionService.weekly(date) });
export const useMonthly = (month: string) =>
  useQuery({ queryKey: ["monthly", month], queryFn: () => nutritionService.monthly(month) });
export const useAnalytics = (from: string, to: string) =>
  useQuery({
    queryKey: ["analytics", from, to],
    queryFn: () => nutritionService.analytics(from, to),
    enabled: Boolean(from && to && from <= to),
    placeholderData: keepPreviousData,
  });
export const useGoal = () => useQuery({ queryKey: ["goal"], queryFn: goalService.get });
export const useWeights = () => useQuery({ queryKey: ["weights"], queryFn: weightService.list });

/** Saves a change, then refreshes everything on screen so all totals stay in step. */
export function useSave<Input, Output>(mutationFn: (input: Input) => Promise<Output>) {
  const client = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => client.invalidateQueries({ predicate: (query) => query.queryKey[0] !== USER_KEY[0] }),
  });
}

/** Clears cached data on every sign-in and sign-out, so accounts never see each other's records. */
export function useSetUser() {
  const client = useQueryClient();
  return (user: User | null) => {
    // Not client.clear(): that would also detach the mounted user query, and nothing would react.
    client.removeQueries({ predicate: (query) => query.queryKey[0] !== USER_KEY[0] });
    client.setQueryData(USER_KEY, user);
  };
}

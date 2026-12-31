import { api } from "@/lib/api";
import type {
  Analytics, Category, DailySummary, Food, FoodInput, Goal, GoalInput, HistoryFilter, HistoryPage,
  Meal, MealInput, PeriodSummary, User, WeightInput, WeightRecord, Weights,
} from "@/types";

export const authService = {
  me: () => api.get<User>("/auth/me"),
  login: (body: { email: string; password: string }) => api.post<User>("/auth/login", body),
  register: (body: { name: string; email: string; password: string }) => api.post<User>("/auth/register", body),
  logout: () => api.post<void>("/auth/logout"),
  updateProfile: (body: { name: string }) => api.patch<User>("/auth/me", body),
  changePassword: (body: { currentPassword?: string; newPassword: string }) => api.put<void>("/auth/password", body),
};
export const mealService = {
  byDate: (date: string) => api.get<Meal[]>("/meals", { date }),
  history: (filter: HistoryFilter) => api.get<HistoryPage>("/meals/history", filter),
  save: (body: MealInput, id?: string) => (id ? api.put<Meal>(`/meals/${id}`, body) : api.post<Meal>("/meals", body)),
  remove: (id: string) => api.delete<void>(`/meals/${id}`),
  duplicate: (id: string, body: { mealDate: string; mealCategoryId: string }) => api.post<Meal>(`/meals/${id}/duplicate`, body),
  removeItem: (id: string) => api.delete<Meal>(`/food-items/${id}`),
};
export const foodService = {
  list: (search?: string) => api.get<Food[]>("/foods", { search }),
  save: (body: FoodInput, id?: string) => (id ? api.put<Food>(`/foods/${id}`, body) : api.post<Food>("/foods", body)),
  remove: (id: string) => api.delete<void>(`/foods/${id}`),
};
export const categoryService = {
  list: () => api.get<Category[]>("/categories"),
  save: (body: { name: string }, id?: string) =>
    id ? api.put<Category>(`/categories/${id}`, body) : api.post<Category>("/categories", body),
  remove: (id: string) => api.delete<void>(`/categories/${id}`),
};
export const nutritionService = {
  daily: (date: string) => api.get<DailySummary>("/nutrition/daily", { date }),
  weekly: (date: string) => api.get<PeriodSummary>("/nutrition/weekly", { date }),
  monthly: (month: string) => api.get<PeriodSummary>("/nutrition/monthly", { month }),
  analytics: (from: string, to: string) => api.get<Analytics>("/nutrition/analytics", { from, to }),
};
export const goalService = {
  get: () => api.get<Goal | null>("/goals"),
  save: (body: GoalInput) => api.put<Goal>("/goals", body),
};
export const weightService = {
  list: () => api.get<Weights>("/weights"),
  save: (body: WeightInput, id?: string) =>
    id ? api.put<WeightRecord>(`/weights/${id}`, body) : api.post<WeightRecord>("/weights", body),
  remove: (id: string) => api.delete<void>(`/weights/${id}`),
};

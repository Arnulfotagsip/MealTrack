export type User = { id: string; name: string; email: string; hasPassword: boolean; hasGoogle: boolean };

export type Totals = { calories: number; protein: number; carbohydrates: number; fat: number };
export type Nutrient = keyof Totals;

export type Food = Totals & { id: string; foodName: string; servingSize: string };
export type FoodInput = Omit<Food, "id">;

/** Nutrition values are for one serving; `totals` accounts for the quantity. */
export type FoodItem = Food & { quantity: number; totals: Totals };

export type Category = { id: string; name: string; isDefault: boolean; mealCount: number };

export type Meal = {
  id: string;
  title: string | null;
  mealDate: string;
  notes: string | null;
  category: { id: string; name: string; isDefault: boolean };
  foodItems: FoodItem[];
  totals: Totals;
};
export type MealInput = {
  title: string;
  mealCategoryId: string;
  mealDate: string;
  notes: string;
  foodItems: (FoodInput & { quantity: number; saveToLibrary: boolean })[];
};

export type DayTotals = Totals & { date: string; mealCount: number };
export type DailySummary = DayTotals & { goal: Totals | null; remaining: Totals | null; percent: Totals | null };
export type PeriodSummary = {
  from: string;
  to: string;
  days: DayTotals[];
  totals: Totals;
  averages: Totals;
  recordedDays: number;
  mealCount: number;
};
export type PeriodAverage = Totals & { period: string; recordedDays: number };
export type Analytics = PeriodSummary & {
  weekly: PeriodAverage[];
  monthly: PeriodAverage[];
  highestDay: DayTotals | null;
  lowestDay: DayTotals | null;
  averageCaloriesPerMeal: number;
  topFoods: { foodName: string; times: number; calories: number }[];
  categories: { name: string; mealCount: number; averageCalories: number }[];
};

export type HistoryFilter = { from?: string; to?: string; categoryId?: string; search?: string; page: number };
export type HistoryPage = {
  page: number;
  pageCount: number;
  dayCount: number;
  mealCount: number;
  days: { date: string; summary: DayTotals; meals: Meal[] }[];
};

export type GoalInput = { dailyCalories: number; dailyProtein: number; dailyCarbohydrates: number; dailyFat: number };
export type Goal = GoalInput & { updatedAt: string };

export type WeightInput = { weight: number; recordedAt: string; notes: string };
export type WeightRecord = { id: string; weight: number; recordedAt: string; notes: string | null };
export type Weights = {
  records: WeightRecord[];
  starting: WeightRecord | null;
  current: WeightRecord | null;
  difference: number | null;
};

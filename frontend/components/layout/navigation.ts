import { Apple, CalendarDays, ChartColumn, History, LayoutDashboard, Scale, Settings, Target, UtensilsCrossed } from "lucide-react";

export const NAVIGATION = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/meals", label: "Daily Meals", icon: UtensilsCrossed },
  { href: "/calendar", label: "Meal Calendar", icon: CalendarDays },
  { href: "/history", label: "Meal History", icon: History },
  { href: "/foods", label: "Food Library", icon: Apple },
  { href: "/analytics", label: "Analytics", icon: ChartColumn },
  { href: "/goals", label: "Nutrition Goals", icon: Target },
  { href: "/weight", label: "Weight Tracking", icon: Scale },
  { href: "/settings", label: "Settings", icon: Settings },
];

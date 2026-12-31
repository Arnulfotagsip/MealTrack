import type { Metadata } from "next";
import { MealsPage } from "@/components/pages/meals";

export const metadata: Metadata = { title: "Daily Meals" };

export default function Page() {
  return <MealsPage />;
}

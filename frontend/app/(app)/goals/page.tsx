import type { Metadata } from "next";
import { GoalsPage } from "@/components/pages/goals";

export const metadata: Metadata = { title: "Nutrition Goals" };

export default function Page() {
  return <GoalsPage />;
}

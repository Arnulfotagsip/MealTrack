import type { Metadata } from "next";
import { HistoryPage } from "@/components/pages/history";

export const metadata: Metadata = { title: "Meal History" };

export default function Page() {
  return <HistoryPage />;
}

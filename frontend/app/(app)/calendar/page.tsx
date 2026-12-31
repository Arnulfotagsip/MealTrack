import type { Metadata } from "next";
import { CalendarPage } from "@/components/pages/calendar";

export const metadata: Metadata = { title: "Meal Calendar" };

export default function Page() {
  return <CalendarPage />;
}

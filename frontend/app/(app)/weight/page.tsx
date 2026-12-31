import type { Metadata } from "next";
import { WeightPage } from "@/components/pages/weight";

export const metadata: Metadata = { title: "Weight Tracking" };

export default function Page() {
  return <WeightPage />;
}

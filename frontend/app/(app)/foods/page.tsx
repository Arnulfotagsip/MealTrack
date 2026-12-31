import type { Metadata } from "next";
import { FoodsPage } from "@/components/pages/foods";

export const metadata: Metadata = { title: "Food Library" };

export default function Page() {
  return <FoodsPage />;
}

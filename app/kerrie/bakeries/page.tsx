import type { Metadata } from "next";
import { BakeryList } from "../_components/bakeries/bakery-list";

export const metadata: Metadata = { title: "the bakery list" };

export default function BakeriesPage() {
  return <BakeryList />;
}

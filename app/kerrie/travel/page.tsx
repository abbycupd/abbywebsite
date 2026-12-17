import type { Metadata } from "next";
import { Travel } from "../_components/travel/travel";

export const metadata: Metadata = { title: "the travel agency" };

export default function TravelPage() {
  return <Travel />;
}

import type { Metadata } from "next";
import { House } from "../_components/house/house";

export const metadata: Metadata = { title: "home" };

export default function HousePage() {
  return <House />;
}

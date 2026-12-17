import type { Metadata } from "next";
import { Radio } from "../_components/radio/radio";

export const metadata: Metadata = { title: "town radio" };

export default function RadioPage() {
  return <Radio />;
}

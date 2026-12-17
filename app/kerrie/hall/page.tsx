import type { Metadata } from "next";
import { Hall } from "../_components/hall/hall";

export const metadata: Metadata = { title: "the town hall" };

export default function HallPage() {
  return <Hall />;
}

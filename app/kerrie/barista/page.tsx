import type { Metadata } from "next";
import { Barista } from "../_components/barista/barista";

export const metadata: Metadata = { title: "make a coffee" };

export default function BaristaPage() {
  return <Barista />;
}

import type { Metadata } from "next";
import { Surf } from "../_components/surf/surf";

export const metadata: Metadata = { title: "the surf shack" };

export default function SurfPage() {
  return <Surf />;
}

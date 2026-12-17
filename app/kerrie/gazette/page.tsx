import type { Metadata } from "next";
import { Gazette } from "../_components/gazette/gazette";

export const metadata: Metadata = { title: "the gazette" };

export default function GazettePage() {
  return <Gazette />;
}

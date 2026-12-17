import type { Metadata } from "next";
import { Pub } from "../_components/pub/pub";

export const metadata: Metadata = { title: "the pub" };

export default function PubPage() {
  return <Pub />;
}

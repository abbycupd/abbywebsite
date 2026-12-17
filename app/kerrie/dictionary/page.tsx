import type { Metadata } from "next";
import { Dictionary } from "../_components/dictionary/dictionary";

export const metadata: Metadata = { title: "the dictionary" };

export default function DictionaryPage() {
  return <Dictionary />;
}

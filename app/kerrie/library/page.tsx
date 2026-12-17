import type { Metadata } from "next";
import { Library } from "../_components/library/library";

export const metadata: Metadata = { title: "the library" };

export default function LibraryPage() {
  return <Library />;
}

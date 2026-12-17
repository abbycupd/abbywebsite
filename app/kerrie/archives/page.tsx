import type { Metadata } from "next";
import { Scrapbook } from "../_components/memories/scrapbook";

export const metadata: Metadata = { title: "the archives" };

export default function ArchivesPage() {
  return <Scrapbook />;
}

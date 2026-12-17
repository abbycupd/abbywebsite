import type { Metadata } from "next";
import { CrumbWorks } from "../_components/crumbs/crumb-works";

export const metadata: Metadata = { title: "the crumb works" };

export default function CrumbsPage() {
  return <CrumbWorks />;
}

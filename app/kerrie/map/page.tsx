import type { Metadata } from "next";
import { OurMap } from "../_components/map/our-map";

export const metadata: Metadata = { title: "our map." };

export default function MapPage() {
  return <OurMap />;
}

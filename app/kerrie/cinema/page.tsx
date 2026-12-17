import type { Metadata } from "next";
import { Cinema } from "../_components/cinema/cinema";

export const metadata: Metadata = { title: "the cinema" };

export default function CinemaPage() {
  return <Cinema />;
}

import type { Metadata } from "next";
import { OutingsLog } from "../_components/outings/outings-log";

export const metadata: Metadata = { title: "days out" };

export default function OutingsPage() {
  return <OutingsLog />;
}

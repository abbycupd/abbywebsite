import type { Metadata } from "next";
import { Arcade } from "../_components/arcade/arcade";

export const metadata: Metadata = { title: "the arcade" };

export default function ArcadePage() {
  return <Arcade />;
}

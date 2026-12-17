import type { Metadata } from "next";
import { CoffeeTrail } from "../_components/coffee/coffee-trail";

export const metadata: Metadata = { title: "coffee" };

export default function CoffeePage() {
  return <CoffeeTrail />;
}

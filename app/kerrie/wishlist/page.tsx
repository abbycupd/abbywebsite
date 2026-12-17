import type { Metadata } from "next";
import { Wishlist } from "../_components/wishlist/wishlist";

export const metadata: Metadata = { title: "wishlist." };

export default function WishlistPage() {
  return <Wishlist />;
}

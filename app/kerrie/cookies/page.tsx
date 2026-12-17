import type { Metadata } from "next";
import { CookieClub } from "../_components/cookies/cookie-club";

export const metadata: Metadata = { title: "the cookie club" };

export default function CookiesPage() {
  return <CookieClub />;
}

import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { Caveat, Fraunces, Kalam } from "next/font/google";
import styles from "./kerrie.module.css";
import { KerrieProviders } from "./_components/providers";

/*
 * Private section layout.
 *
 * - Fonts are self-hosted by next/font at build time: no runtime requests
 *   to Google Fonts, and they only load on these pages.
 * - Robots metadata keeps every page here out of search engines. The
 *   section is not listed in the sitemap, the nav or robots.txt (listing it
 *   in robots.txt would only advertise the path).
 * - None of this is the security boundary. That's the data layer: see
 *   _lib/data/ and docs/kerrie.md.
 */

const display = Fraunces({
  subsets: ["latin"],
  variable: "--k-font-display",
  display: "swap",
  axes: ["SOFT", "WONK", "opsz"],
  style: ["normal", "italic"],
});

const hand = Caveat({
  subsets: ["latin"],
  variable: "--k-font-hand",
  display: "swap",
});

const body = Kalam({
  subsets: ["latin"],
  variable: "--k-font-body",
  display: "swap",
  weight: ["300", "400", "700"],
});

export const metadata: Metadata = {
  title: { absolute: "a little town", template: "%s · a little town" },
  description: "Private.",
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: { index: false, follow: false, noimageindex: true },
  },
  alternates: { canonical: null },
  openGraph: null,
  twitter: null,
  referrer: "no-referrer",
  manifest: null,
};

export const viewport: Viewport = {
  themeColor: "#f2e3cb",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

/**
 * Safety net: a production build leaves this whole section out (every
 * /kerrie page renders the site's 404) unless it has been deliberately
 * switched on AND has a private database to talk to, or is explicitly built
 * as a local prototype. So merging can't publish even the demo shell, and a
 * half-configured build can't put up a gate that doesn't open.
 * `next dev` always shows it. Tested by scripts/realville-db/guard.test.mjs.
 */
const PRIVATE_DATABASE =
  process.env.NEXT_PUBLIC_KERRIE_DATA_SOURCE === "supabase" &&
  !!(process.env.NEXT_PUBLIC_KERRIE_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL) &&
  !!(process.env.NEXT_PUBLIC_KERRIE_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
const ENABLED = process.env.NODE_ENV !== "production" || PRIVATE_DATABASE || process.env.KERRIE_ENABLE_PROTOTYPE === "1";

export default function KerrieLayout({ children }: { children: React.ReactNode }) {
  if (!ENABLED) notFound();
  return (
    <div className={`${styles.root} ${display.variable} ${hand.variable} ${body.variable}`}>
      <KerrieProviders>{children}</KerrieProviders>
    </div>
  );
}

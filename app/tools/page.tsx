import type { Metadata } from "next";
import { SiteNav } from "@/components/site-nav";
import { SiteFooter } from "@/components/site-footer";
import { ToolCard } from "@/components/tool-card";
import { tools } from "@/data/tools";

export const metadata: Metadata = {
  title: "Tools",
  description:
    "Free, open-source software by Abby Brennan, including QR Studio: free QR codes, forever. No accounts, no subscriptions, no expiry dates.",
  alternates: { canonical: "/tools/" },
};

export default function ToolsPage() {
  return (
    <>
      <SiteNav />
      <main id="main" className="container-page py-16">
        <p className="label mb-2">free &amp; open source</p>
        <h1 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">Tools</h1>
        <p className="mt-4 max-w-prose text-graphite">
          Small, useful software I&rsquo;ve built and given away. Free to use, with no accounts,
          adverts or subscriptions, and the source is on GitHub.
        </p>

        <div className="mt-12 grid gap-5">
          {tools.map((tool) => (
            <ToolCard key={tool.slug} tool={tool} />
          ))}
        </div>

        <p className="label mt-10">more on the way.</p>
      </main>
      <SiteFooter />
    </>
  );
}

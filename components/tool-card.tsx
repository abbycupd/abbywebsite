import { ArrowUpRight, Github } from "lucide-react";
import type { Tool } from "@/data/tools";

const statusLabel = {
  available: "Available",
  "in-development": "In development",
} as const;

export function ToolCard({ tool }: { tool: Tool }) {
  const live = tool.status === "available";

  return (
    <article
      id={tool.slug}
      aria-labelledby={`${tool.slug}-name`}
      className={`scroll-mt-8 rounded-xl border p-6 sm:p-8 ${
        live ? "border-mist bg-paper" : "border-dashed border-mist"
      }`}
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <span
          className={`label inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 ${
            live ? "border-ink/20 text-ink" : "border-mist"
          }`}
        >
          <span
            aria-hidden
            className={`h-1.5 w-1.5 rounded-full ${live ? "bg-roast" : "border border-graphite"}`}
          />
          {statusLabel[tool.status]}
        </span>
        <span className="label">{tool.platform}</span>
        {tool.licence && <span className="label">{tool.licence} licence</span>}
      </div>

      <h2 id={`${tool.slug}-name`} className="mt-5 font-display text-2xl font-semibold tracking-tight sm:text-3xl">
        {tool.name}
      </h2>
      <p className="mt-2 font-display text-lg font-medium tracking-tight text-roast text-balance">{tool.tagline}</p>
      <p className="mt-4 max-w-prose text-[15px] leading-relaxed text-graphite">{tool.description}</p>

      <ul className="mt-5 max-w-prose space-y-1.5 text-sm text-graphite">
        {tool.features.map((f) => (
          <li key={f} className="flex gap-2.5">
            <span aria-hidden className="text-roast">
              ·
            </span>
            {f}
          </li>
        ))}
      </ul>

      <div className="mt-6">
        <p className="label mb-2">built with</p>
        <ul className="flex flex-wrap gap-1.5" aria-label={`${tool.name} technology`}>
          {tool.stack.map((t) => (
            <li key={t} className="label rounded-full border border-mist px-2 py-0.5">
              {t}
            </li>
          ))}
        </ul>
      </div>

      {(tool.launch || tool.source || tool.note) && (
        <div className="mt-7 flex flex-wrap items-center gap-3">
          {live && tool.launch && (
            // A plain link, not next/link: tools are static pages outside the Next app.
            <a
              href={tool.launch.href}
              className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-sm font-medium text-cream transition-colors hover:bg-roast"
            >
              {tool.launch.label}
              <ArrowUpRight size={15} aria-hidden />
            </a>
          )}
          {tool.source && (
            <a
              href={tool.source.href}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-mist px-4 py-2 text-sm font-medium text-ink transition-colors hover:border-ink/30"
            >
              <Github size={15} aria-hidden />
              {tool.source.label}
            </a>
          )}
          {tool.note && <p className="label max-w-prose">{tool.note}</p>}
        </div>
      )}
    </article>
  );
}

"use client";

import { useLedger } from "./use-ledger";

/**
 * The one song (or film) a room makes a fuss of. It's only a favourite with a
 * spotlight on it: it isn't anybody's banger of the day, and it doesn't claim
 * anyone has watched it.
 */
export function useFeature(id: "song" | "film") {
  const { items, edit, ui } = useLedger<"features">("features", {
    prefix: "",
    blank: () => ({ id: "", title: "", by: "", url: "", note: "" }),
    fields: [
      { key: "title", kind: "text", label: "title", required: true, max: 120 },
      { key: "by", kind: "text", label: id === "song" ? "who by" : "directed by", max: 120 },
      { key: "url", kind: "text", label: "a link", max: 400, placeholder: "https://" },
      { key: "note", kind: "text", label: "a word about it", max: 160 },
    ],
    titles: ["Put it up", id === "song" ? "The featured song" : "The featured film"],
    saved: ["Up it goes.", "Changed."],
    gone: "Taken down.",
  });
  const it = items.find((f) => f.id === id);
  return { it, ui, change: () => edit(it ?? { id }) };
}

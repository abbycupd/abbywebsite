"use client";

import { useMemo, useState } from "react";
import k from "../../kerrie.module.css";
import r from "../rooms/rooms.module.css";
import s from "./library.module.css";
import { Dialog } from "../dialog";
import { ScorePair, type FieldSpec } from "../logbook/kit";
import { StarIcon } from "../icons";
import { Nothing, Room, Section } from "../rooms/room";
import { useLedger } from "../rooms/use-ledger";
import { useData } from "../../_lib/store";
import { PEOPLE, PERSON_IDS, WHOSE, type Book, type BookStatus, type Person } from "../../_lib/types";
import { cx, formatDay, hashString } from "../../_lib/util";

const SPINES = ["#a9553f", "#33465b", "#5d7859", "#d8a748", "#8a5a7a", "#2f5a4e", "#c98f86", "#6f8ea6", "#e8dcc5", "#3b2b22"];
const SHELVES: { id: BookStatus; title: string; none: string }[] = [
  { id: "reading", title: "On the go", none: "Nobody's in the middle of anything." },
  { id: "read", title: "Finished", none: "Nothing finished yet. No rush." },
  { id: "want", title: "Want to read", none: "The pile is, unbelievably, empty." },
];
const fav = (p: Person) => (p === "abby" ? "favouriteAbby" : "favouriteKerrie") as "favouriteAbby" | "favouriteKerrie";
const pale = (hex: string) => [1, 3, 5].reduce((n, i) => n + parseInt(hex.slice(i, i + 2), 16), 0) > 430;

export function Library() {
  const { me } = useData();
  const other = PERSON_IDS.find((p) => p !== me)!;
  const [who, setWho] = useState<"all" | Person>("all");
  const [openId, setOpenId] = useState("");

  const fields: FieldSpec[] = [
    { key: "title", kind: "text", label: "title", required: true, max: 140 },
    { key: "author", kind: "text", label: "who wrote it", max: 100 },
    { key: "status", kind: "choice", label: "where is it?", options: [{ id: "want", label: "want to read" }, { id: "reading", label: "reading now" }, { id: "read", label: "read" }] },
    { key: "reader", kind: "choice", label: "whose?", options: WHOSE },
    { kind: "scores" },
    { key: fav(me), kind: "toggle", label: "one of my favourites" },
    { key: "recommendTo", kind: "choice", label: "press it on somebody?", options: [{ id: "", label: "no" }, ...PERSON_IDS.map((p) => ({ id: p, label: PEOPLE[p].name }))] },
    { key: "recommendWhy", kind: "text", label: "why they'd like it", max: 160 },
    { key: "finished", kind: "date", label: "finished on" },
    { key: "colour", kind: "swatch", label: "spine", colours: SPINES },
    { key: "notes", kind: "textarea", label: "notes" },
  ];
  const books = useLedger<"books">("books", {
    prefix: "book-",
    blank: () => ({ id: "", title: "", author: "", status: "want", reader: "both", favouriteAbby: false, favouriteKerrie: false, scoreAbby: null, scoreKerrie: null, recommendTo: "", recommendWhy: "", finished: "", colour: SPINES[Math.floor(Math.random() * 8)], notes: "" }),
    fields,
    titles: ["Shelve a book", "Correct the card"],
    saved: ["Shelved.", "Card corrected."],
    gone: "Off the shelf.",
  });
  const passages = useLedger<"passages">("passages", {
    prefix: "passage-",
    blank: () => ({ id: "", text: "", bookId: "", source: "", page: "", note: "" }),
    fields: [
      { key: "text", kind: "textarea", label: "the passage", max: 2000 },
      { key: "bookId", kind: "select", label: "from", options: [{ id: "", label: "somewhere else" }, ...books.items.map((b) => ({ id: b.id, label: b.title }))] },
      { kind: "row", fields: [{ key: "source", kind: "text", label: "where, if it isn't on our shelves", max: 120 }, { key: "page", kind: "text", label: "page", max: 12 }] },
      { key: "note", kind: "text", label: "why this bit?", max: 200 },
    ],
    titles: ["Copy out a passage", "Change the passage"],
    saved: ["Copied out.", "Changed."],
    tidy: (d) => (d.text.trim() ? d : "There's nothing copied out yet."),
  });

  const shown = useMemo(() => books.items.filter((b) => who === "all" || b.reader === who || b.reader === "both").sort((a, b) => (b.finished || "").localeCompare(a.finished || "") || a.title.localeCompare(b.title)), [books.items, who]);
  const forMe = books.items.filter((b) => b.recommendTo === me && b.status !== "read");
  const open = books.items.find((b) => b.id === openId);
  const star = (b: Book) => void books.save({ ...b, [fav(me)]: !b[fav(me)] });

  return (
    <Room title="the library" place="library" meta={`${books.items.filter((b) => b.status === "read").length} read, no fines`}>
      <div className={s.desk}>
        <div className={k.segmented} role="group" aria-label="Whose books">
          {([["all", "all of it"], ["abby", PEOPLE.abby.name], ["kerrie", PEOPLE.kerrie.name]] as const).map(([id, t]) => (
            <label key={id}>
              <input type="radio" name="who" checked={who === id} onChange={() => setWho(id)} />
              <span>{t}</span>
            </label>
          ))}
        </div>
        <button type="button" className={`${k.btn} ${k.btnPrimary}`} onClick={() => books.edit({ reader: who === "all" ? "both" : who })}>
          add a book
        </button>
      </div>

      {forMe.map((b) => (
        <p key={b.id} className={s.pressed}>
          {PEOPLE[other].name} thinks you&apos;d like{" "}
          <button type="button" onClick={() => setOpenId(b.id)}>
            {b.title}
          </button>
          {b.recommendWhy && <>: “{b.recommendWhy}”</>}
        </p>
      ))}

      <div className={s.case}>
        {SHELVES.map((shelf) => {
          const row = shown.filter((b) => b.status === shelf.id);
          return (
            <section key={shelf.id} className={s.shelf}>
              <h2>{shelf.title}</h2>
              <div className={s.books}>
                {row.map((b) => {
                  const h = hashString(b.id);
                  const colour = b.colour || SPINES[h % SPINES.length];
                  return (
                    <button
                      key={b.id}
                      type="button"
                      className={s.spine}
                      style={{ background: colour, color: pale(colour) ? "#3b2b22" : "#fbf6ec", height: 168 + (h % 5) * 11, width: b.title.length > 26 ? 66 : 46 + ((h >> 4) % 3) * 6 }}
                      aria-label={`${b.title}${b.author ? `, ${b.author}` : ""}`}
                      onClick={() => setOpenId(b.id)}
                    >
                      <i data-band={(h >> 7) % 3} />
                      <span className={s.title}>{b.title}</span>
                      {(b.favouriteAbby || b.favouriteKerrie) && <StarIcon size={15} filled />}
                    </button>
                  );
                })}
                {!row.length && <p className={s.bare}>{shelf.none}</p>}
              </div>
            </section>
          );
        })}
      </div>

      <Section
        title="Copied out"
        action={
          <button type="button" className={k.btn} onClick={() => passages.edit()}>
            copy out a passage
          </button>
        }
      >
        {passages.items.length ? (
          <div className={s.passages}>
            {passages.items.map((p) => {
              const b = books.items.find((x) => x.id === p.bookId);
              return (
                <figure key={p.id}>
                  <blockquote>{p.text}</blockquote>
                  <figcaption>
                    {[b ? [b.title, b.author].filter(Boolean).join(", ") : p.source, p.page && `p. ${p.page}`].filter(Boolean).join(", ")}
                    {p.note && <em>{p.note}</em>}
                    <button type="button" className={r.quiet} onClick={() => passages.edit(p)}>
                      edit
                    </button>
                  </figcaption>
                </figure>
              );
            })}
          </div>
        ) : (
          <Nothing>No passages yet. Copy out the bit you read aloud.</Nothing>
        )}
      </Section>

      <Dialog open={!!open} onClose={() => setOpenId("")} title={open?.title ?? ""}>
        {open && (
          <div className={s.card}>
            {open.author && <p className={s.by}>{open.author}</p>}
            <dl>
              <dt>Shelf</dt>
              <dd>{{ want: "want to read", reading: "reading now", read: `read${open.finished ? `, ${formatDay(open.finished)}` : ""}` }[open.status]}</dd>
              <dt>Whose</dt>
              <dd>{WHOSE.find((x) => x.id === open.reader)?.label}</dd>
              <dt>Out of ten</dt>
              <dd>
                <ScorePair a={open.scoreAbby} b={open.scoreKerrie} />
              </dd>
              <dt>Favourite of</dt>
              <dd>{PERSON_IDS.filter((p) => open[fav(p)]).map((p) => PEOPLE[p].name).join(" and ") || "nobody yet"}</dd>
              {open.recommendTo && (
                <>
                  <dt>For {PEOPLE[open.recommendTo].name}</dt>
                  <dd>{open.recommendWhy || "just trust me"}</dd>
                </>
              )}
            </dl>
            {open.notes && <p>{open.notes}</p>}
            <div className={k.dialogActions}>
              <button type="button" className={k.btn} aria-pressed={open[fav(me)]} onClick={() => star(open)}>
                <StarIcon size={18} filled={open[fav(me)]} /> {open[fav(me)] ? "my favourite" : "favourite it"}
              </button>
              <span className={k.spacer} />
              <button type="button" className={k.btn} onClick={() => (setOpenId(""), passages.edit({ bookId: open.id }))}>
                copy out a bit
              </button>
              <button type="button" className={cx(k.btn, k.btnPrimary)} onClick={() => (setOpenId(""), books.edit(open))}>
                edit
              </button>
            </div>
          </div>
        )}
      </Dialog>
      {books.ui}
      {passages.ui}
    </Room>
  );
}

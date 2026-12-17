"use client";

import { useMemo, useState } from "react";
import k from "../../kerrie.module.css";
import lb from "../logbook/logbook.module.css";
import d from "./dictionary.module.css";
import { SectionHeader } from "../section-header";
import { useToast } from "../providers";
import { PlusIcon, SearchIcon } from "../icons";
import { BLANK_META, RecordEditor, type FieldSpec } from "../logbook/kit";
import { useCollection } from "../../_lib/store";
import { useLexicon } from "../../_lib/lexicon";
import { PEOPLE, type Word } from "../../_lib/types";
import { cx, hashString, newId, plural, todayIso } from "../../_lib/util";

type Draft = Omit<Word, "createdAt" | "updatedAt" | "createdBy" | "updatedBy">;

const blank = (): Draft => ({ id: "", word: "", pronunciation: "", partOfSpeech: "noun", definition: "", example: "", origin: "" });
const POS: Record<string, string> = { noun: "n.", verb: "v.", adjective: "adj.", adverb: "adv.", exclamation: "excl.", phrase: "phr." };
const LETTERS = "abcdefghijklmnopqrstuvwxyz".split("");
const initial = (w: string) => (w.trim()[0] ?? "#").toLowerCase();

export function Dictionary() {
  const { items, save, remove } = useCollection("words");
  const lex = useLexicon();
  const toast = useToast();
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState<Draft | null>(null);

  const sorted = useMemo(() => [...items].sort((a, b) => a.word.localeCompare(b.word, "en", { sensitivity: "base" })), [items]);
  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return sorted;
    return sorted.filter((w) => [w.word, w.definition, w.example, w.origin].some((x) => x.toLowerCase().includes(s)));
  }, [sorted, q]);
  const has = new Set(sorted.map((w) => initial(w.word)));
  const today = sorted.length ? sorted[hashString(todayIso()) % sorted.length] : null;

  const fields: FieldSpec[] = [
    { kind: "row", fields: [
      { key: "word", kind: "text", label: "the word", required: true, placeholder: "snoggle", max: 40 },
      { key: "pronunciation", kind: "text", label: "say it like", placeholder: "SNOG-ul", max: 40 },
    ] },
    { key: "partOfSpeech", kind: "choice", label: "what sort of word?", options: Object.keys(POS).map((p) => ({ id: p, label: p })) },
    { key: "definition", kind: "textarea", label: "what it means", placeholder: "To burrow further into a blanket when someone suggests leaving the house." },
    { key: "example", kind: "text", label: "used in a sentence", placeholder: "“Don't snoggle, the bus is in four minutes.”", max: 200 },
    { key: "origin", kind: "text", label: "where it came from", placeholder: "Coined in a queue.", max: 200 },
  ];

  const onSave = async (x: Draft) => {
    const existing = x.id ? items.find((w) => w.id === x.id) : undefined;
    const rec = { ...(existing ?? BLANK_META), ...x, id: x.id || newId("w-"), word: x.word.trim() } as Word;
    if (await save(rec)) {
      setEditing(null);
      toast(existing ? "Entry revised." : "Entered into the dictionary.");
    }
  };
  const onDelete = async () => {
    const rec = items.find((w) => w.id === editing?.id);
    if (rec && (await remove(rec.id))) {
      setEditing(null);
      toast("Struck from the record.", { label: "Undo", onAction: () => void save(rec) });
    }
  };

  const first = shown[0]?.word;
  const last = shown[shown.length - 1]?.word;

  return (
    <div className={cx(lb.page, d.page)}>
      <SectionHeader title="the dictionary" place="dictionary" meta={plural(items.length, "word")} />
      <div className={lb.toolbar}>
        <label className={d.search}>
          <SearchIcon size={18} />
          <input className={k.input} type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="look something up…" aria-label="Search the dictionary" />
        </label>
        <span className={k.spacer} />
        <button type="button" className={`${k.btn} ${k.btnPrimary}`} onClick={() => setEditing(blank())}>
          <PlusIcon size={18} /> new word
        </button>
      </div>

      <main id="main" className={lb.wrap}>
        <article className={d.book}>
          <header className={d.running}>
            <span>{first ?? "—"}</span>
            <span className={d.runTitle}>
              {lex.places.dictionary?.name ?? `The ${lex.townName} Dictionary`} <i>of things only we say</i>
            </span>
            <span>{last ?? "—"}</span>
          </header>

          {today && !q && (
            <aside className={d.wotd}>
              <span className={d.wotdLabel}>word of the day</span>
              <button type="button" className={d.wotdWord} onClick={() => setEditing(today)}>
                {today.word}
              </button>
              <span className={d.wotdDef}>{today.definition}</span>
            </aside>
          )}

          <div className={d.columns}>
            {shown.length === 0 && <p className={lb.empty}>{q ? "No such word. Yet." : "No words yet. Make one up."}</p>}
            {shown.map((w, i) => {
              const letter = initial(w.word);
              const newLetter = i === 0 || initial(shown[i - 1].word) !== letter;
              return (
                <div key={w.id} className={d.entryWrap}>
                  {newLetter && (
                    <h2 id={`letter-${letter}`} className={d.letter}>
                      {letter.toUpperCase()}
                    </h2>
                  )}
                  <button type="button" className={d.entry} onClick={() => setEditing(w)}>
                    <b className={d.head}>{w.word}</b>
                    {w.pronunciation && <span className={d.pron}> /{w.pronunciation}/ </span>}
                    {w.partOfSpeech && <i className={d.pos}> {POS[w.partOfSpeech] ?? w.partOfSpeech} </i>}
                    <span className={d.def}>{w.definition}</span>
                    {w.example && <span className={d.ex}> {w.example}</span>}
                    {w.origin && <span className={d.origin}> [{w.origin}{w.createdBy ? ` Added by ${PEOPLE[w.createdBy].name}.` : ""}]</span>}
                  </button>
                </div>
              );
            })}
          </div>
        </article>
        <nav className={d.thumbs} aria-label="Jump to a letter">
          {LETTERS.map((l) =>
            has.has(l) && !q ? (
              <a key={l} href={`#letter-${l}`} onClick={(e) => {
                e.preventDefault();
                document.getElementById(`letter-${l}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
              }}>
                {l}
              </a>
            ) : (
              <span key={l} aria-hidden="true">
                {l}
              </span>
            ),
          )}
        </nav>
      </main>

      <RecordEditor<Draft>
        open={!!editing}
        title={editing?.id ? `Revise “${editing.word}”` : "A new word"}
        initial={editing ?? blank()}
        fields={fields}
        submitLabel={editing?.id ? "Save" : "Enter it"}
        deleteLabel="Strike it out"
        onSave={(x) => void onSave(x)}
        onDelete={editing?.id ? () => void onDelete() : undefined}
        onClose={() => setEditing(null)}
      />
    </div>
  );
}

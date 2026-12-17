"use client";

import Link from "next/link";
import { useRef, useState, type ChangeEvent } from "react";
import k from "../../kerrie.module.css";
import r from "../rooms/rooms.module.css";
import s from "./hall.module.css";
import { Room, Section, Spot, Tabs, Nothing, line, range, useTab } from "../rooms/room";
import { useLedger } from "../rooms/use-ledger";
import { useFeature } from "../rooms/use-feature";
import { BLANK_META } from "../logbook/kit";
import { DatesStrip } from "../memories/dates-strip";
import { LandmarkEditor } from "../town/landmark-dialogs";
import { Portrait, DogStill } from "../town/people";
import { useLooks } from "../town/wardrobe";
import { useDogSheet } from "../rooms/us";
import { useToast } from "../providers";
import { useData } from "../../_lib/store";
import { LEXICON_DEFAULTS, placeKey, useLexicon, type LexiconKey } from "../../_lib/lexicon";
import { destinations, type DestId } from "../../_lib/town/plan";
import { CELL, DOG_CELL, DOG_POSE } from "../../_lib/art";
import { linkHost, safeLink } from "../../_lib/links";
import { compare, gather, putBack, readRecords, type Comparison, type TownRecords } from "../../_lib/records";
import { ARCHETYPES, DISTRICTS, PEOPLE, PERSON_IDS, type Artwork, type Landmark, type Person } from "../../_lib/types";
import { formatDay, todayIso } from "../../_lib/util";

const TABS = [["town", "buildings"], ["signs", "signs & words"], ["dates", "dates"], ["links", "links"], ["pictures", "pictures"], ["records", "records"]] as const;
type Tab = (typeof TABS)[number][0];

export function Hall() {
  const lex = useLexicon();
  const [tab, setTab] = useTab<Tab>(TABS.map(([id]) => id), "town");
  return (
    <Room
      title="the town hall" place="hall"
      meta="mind the polish"
      tabs={<Tabs label="Departments" tabs={TABS} value={tab} onPick={setTab} />}
      scene={
        <svg viewBox="0 0 1100 340" preserveAspectRatio="xMidYMax slice" role="group" aria-label="The town hall's front desk">
          <rect width={1100} height={340} fill="#cfd8c6" />
          {range(5).map((i) => (
            <g key={i} transform={`translate(${70 + i * 240} 0)`} {...line}>
              <path d="M-26 0h52v22h-52zM-20 22h40v250h-40zM-28 272h56v18h-56z" fill="#f6eddc" />
              <path d="M-9 26v242M9 26v242" stroke="rgba(59,43,34,.25)" />
            </g>
          ))}
          <rect y={288} width={1100} height={52} fill="#e8dcc5" />
          {range(20).map((i) => (
            <path key={i} d={`M${i * 58} 288l29 26-29 26-29-26z`} fill={i % 2 ? "#6b7c74" : "#b9c4b4"} stroke="none" />
          ))}
          <path d="M0 288h1100" stroke="#3b2b22" strokeWidth={3} />
          <g {...line}>
            <path d="M420 46h260l-14 46H434z" fill="#33465b" />
            <text x={550} y={78} textAnchor="middle" stroke="none" fill="#fbf6ec" style={{ fontFamily: "var(--k-font-display), Georgia, serif", fontWeight: 700, fontSize: Math.min(27, 400 / lex.townName.length) }}>
              {lex.townName}
            </text>
            <path d="M392 306V206h316v100z" fill="#7d5034" />
            <path d="M376 206h348v-16H376z" fill="#9c6f47" />
            {range(3).map((i) => (
              <path key={i} d={`M${408 + i * 98} 224h86v66h-86z`} fill="none" stroke="rgba(0,0,0,.35)" />
            ))}
            <path d="M536 190c0-20 28-20 28 0zM550 174v-6" fill="#d8a748" />
          </g>
          <Spot label="Buildings" onPress={() => setTab("town")}>
            <g transform="translate(190 120)" {...line}>
              <path d="M-62 -30h124v88H-62z" fill="#fbf6ec" />
              <path d="M-48 46V14l16-14 16 14v32zM-8 46V-6h24v52zM24 46V20l14-10 14 10v26z" fill="#c98f86" strokeWidth={2} />
            </g>
          </Spot>
          <Spot label="Records" onPress={() => setTab("records")}>
            <g transform="translate(905 290)" {...line}>
              {range(3).map((i) => (
                <g key={i}>
                  <path d={`M-48 ${-i * 46}h96v-46h-96z`} fill="#6f8ea6" />
                  <path d={`M-16 ${-i * 46 - 28}h32v14h-32z`} fill="#fbf6ec" strokeWidth={2} />
                  <path d={`M-6 ${-i * 46 - 9}h12`} strokeWidth={4} />
                </g>
              ))}
              <path d="M-40 -138l6-18h52l6 18z" fill="#f1d9a8" strokeWidth={2} />
            </g>
          </Spot>
          <Spot label="Signs and words" onPress={() => setTab("signs")}>
            <g transform="translate(430 190)" {...line}>
              <path d="M-14 0v-20q0-16 14-16t14 16V0z" fill="#c4553f" />
              <path d="M-20 -8h40V0h-40z" fill="#583622" />
            </g>
          </Spot>
        </svg>
      }
    >
      {tab === "town" && <Buildings />}
      {tab === "signs" && <Signs />}
      {tab === "dates" && <DatesStrip />}
      {tab === "links" && <Links />}
      {tab === "pictures" && <Pictures />}
      {tab === "records" && <Records />}
    </Room>
  );
}

function Buildings() {
  const { data } = useData();
  const [editing, setEditing] = useState<Landmark | "new" | null>(null);
  return (
    <>
      <div className={r.head}>
        <p style={{ margin: 0, maxWidth: "60ch" }}>Our own buildings: what they&apos;re called, where they stand and what&apos;s behind the door. The shops are further down.</p>
        <button type="button" className={`${k.btn} ${k.btnPrimary}`} onClick={() => setEditing("new")}>
          build something
        </button>
      </div>
      {DISTRICTS.map((d) => {
        const list = data.landmarks.filter((l) => l.district === d.id).sort((a, b) => a.order - b.order);
        return (
          list.length > 0 && (
            <Section key={d.id} title={d.label}>
              <ul className={r.log}>
                {list.map((l) => (
                  <li key={l.id}>
                    <span className={r.when}>{ARCHETYPES.find((a) => a.id === l.archetype)?.label}</span>
                    <div>
                      <h3>{l.name}</h3>
                      {l.subtitle && <p>{l.subtitle}</p>}
                    </div>
                    <button type="button" className={k.btn} aria-label={`Edit ${l.name}`} onClick={() => setEditing(l)}>
                      edit
                    </button>
                  </li>
                ))}
              </ul>
            </Section>
          )
        );
      })}
      {!data.landmarks.length && <Nothing>No buildings of our own yet.</Nothing>}
      <Shops />
      <LandmarkEditor editing={editing} onClose={() => setEditing(null)} />
    </>
  );
}

const SHOPS: DestId[] = ["notices", "coffee", "bakeries", "cookies", "wishlist", "gazette", "dictionary", "library", "archives", "radio", "cinema", "crumbs", "arcade", "travel", "post", "hall", "park", "surf", "beach", "map"];
/** These are named under "signs & words" already; only their description is here. */
const NAMED_ELSEWHERE: DestId[] = ["coffee", "beach"];

/** The places that come with the town. They can be renamed and described, not knocked down. */
function Shops() {
  const { data, save, remove } = useData();
  const lex = useLexicon();
  const toast = useToast();
  const [typed, setTyped] = useState<Record<string, string>>({});
  const now = destinations(lex);
  const first = destinations({ ...lex, places: {} });
  const keep = async (key: string, shown: string, original: string) => {
    if (!(key in typed)) return;
    const v = typed[key].trim();
    const old = data.lexicon.find((e) => e.id === key);
    let ok = true;
    if (v !== shown) {
      if (v && v !== original) ok = await save("lexicon", { ...(old ?? BLANK_META), id: key, value: v });
      else if (old) ok = await remove("lexicon", key);
      if (ok) toast(v && v !== original ? "Repainted." : "Back to how it was.");
    }
    if (ok) setTyped(({ [key]: _, ...rest }) => rest);
  };
  const box = (id: DestId, part: "name" | "sub") => {
    const key = placeKey(id, part);
    const field = part === "name" ? "title" : "blurb";
    const shown = now[id][field];
    const original = first[id][field];
    return (
      <div className={k.field}>
        <label className={k.fieldLabel} htmlFor={key}>
          {part === "name" ? original : NAMED_ELSEWHERE.includes(id) ? `about ${now[id].title}` : "a line about it"}
        </label>
        <input id={key} className={k.input} value={typed[key] ?? shown} maxLength={part === "name" ? 24 : 70} placeholder={original} aria-label={part === "name" ? `Name of ${original}` : `About ${now[id].title}`} onChange={(e) => setTyped((t) => ({ ...t, [key]: e.target.value }))} onBlur={() => void keep(key, shown, original)} onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()} />
      </div>
    );
  };
  return (
    <Section title="The shops and the rest">
      <p className={k.fieldHint}>These came with the town. Saved as you leave each box. Empty one to put it back to how it came.</p>
      <ul className={s.shops}>
        {SHOPS.map((id) => (
          <li key={id}>
            {!NAMED_ELSEWHERE.includes(id) && box(id, "name")}
            {box(id, "sub")}
          </li>
        ))}
      </ul>
    </Section>
  );
}

/** Every sign and phrase, in the words the town uses for them. `|` splits a list. */
const SIGNS: { title: string; keys: [LexiconKey, string, string?][] }[] = [
  { title: "At the gates", keys: [["townName", "the town's name"], ["tagline", "the plank under the sign"], ["population", "population"]] },
  { title: "Over the doors", keys: [["coffeeName", "the coffee log"], ["outingsName", "the outings log"], ["outingsSub", "underneath it"], ["pubName", "the pub"], ["cafeGame", "the coffee-making game"], ["beachName", "the beach"], ["farCity", "where the coach goes"], ["farCitySub", "underneath it"], ["gazetteName", "the newspaper"], ["gazetteMotto", "its motto"]] },
  { title: "Buses and stops", keys: [["busNumber", "the bus"], ["busName", "its name"], ["coachNumber", "the coach"], ["coachName", "its name"], ["stopGates", "first stop"], ["stopMain", "second stop"], ["stopCity", "third stop"], ["stopPark", "the park stop"], ["stopAfield", "out of town"]] },
  { title: "Things we say", keys: [["ratingWord", "the rating word", "One letter a point, so five letters is out of five."], ["chatLines", "things we say while standing about", "Split them with |"], ["togetherName", "the both-of-us button"], ["secretWord", "the secret word"], ["secretName", "what lives in the drain"], ["dogName", "the dog's name"], ["dogLines", "what the dog says", "Split them with |"]] },
];

function Signs() {
  const { data, save, remove } = useData();
  const lex = useLexicon();
  const toast = useToast();
  const [typed, setTyped] = useState<Partial<Record<LexiconKey, string>>>({});
  const keep = async (key: LexiconKey) => {
    const v = typed[key];
    if (v === undefined || v === lex[key]) return;
    const old = data.lexicon.find((e) => e.id === key);
    const ok = v.trim() && v.trim() !== LEXICON_DEFAULTS[key] ? await save("lexicon", { ...(old ?? BLANK_META), id: key, value: v.trim() }) : old ? await remove("lexicon", key) : true;
    setTyped((t) => {
      const { [key]: _, ...rest } = t;
      return rest;
    });
    if (ok) toast(v.trim() ? "Repainted." : "Back to how it was.");
  };
  return (
    <>
      {SIGNS.map((g) => (
        <Section key={g.title} title={g.title}>
          <div className={s.signs}>
            {g.keys.map(([key, label, hint]) => (
              <div key={key} className={k.field} data-long={lex[key].length > 44 || undefined}>
                <label className={k.fieldLabel} htmlFor={`sign-${key}`}>
                  {label}
                </label>
                <input id={`sign-${key}`} className={k.input} value={typed[key] ?? lex[key]} maxLength={600} placeholder={LEXICON_DEFAULTS[key]} onChange={(e) => setTyped((t) => ({ ...t, [key]: e.target.value }))} onBlur={() => void keep(key)} onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()} />
                {hint && <span className={k.fieldHint}>{hint}</span>}
              </div>
            ))}
          </div>
        </Section>
      ))}
      <p className={k.fieldHint}>Saved as you leave each box. Empty one to put it back to how it came.</p>
    </>
  );
}

const SHELVES = [
  { id: "", label: "just keep it" },
  { id: "games", label: "the arcade shelf" },
  { id: "travel", label: "the travel agency" },
];

function Links() {
  const { data } = useData();
  const links = useLedger<"links">("links", {
    prefix: "link-",
    blank: () => ({ id: "", label: "", url: "", note: "", shelf: "" }),
    fields: [
      { key: "label", kind: "text", label: "what is it?", required: true, max: 60 },
      { key: "url", kind: "text", label: "the address", required: true, max: 400, placeholder: "https://" },
      { key: "note", kind: "text", label: "a word about it", max: 90 },
      { key: "shelf", kind: "choice", label: "where should it go?", options: SHELVES },
    ],
    titles: ["Add a link", "Change the link"],
  });
  const song = useFeature("song");
  const film = useFeature("film");
  const playlist = data.links.find((l) => l.id === "playlist");
  const slot = (f: ReturnType<typeof useFeature>, where: string) => (
    <li>
      <span className={r.when}>{where}</span>
      <div>
        <h3>{f.it ? f.it.title : "nothing up"}</h3>
        {f.it?.by && <p>{f.it.by}</p>}
      </div>
      <button type="button" className={k.btn} aria-label={`${f.it ? "Change" : "Choose"} what's up ${where}`} onClick={f.change}>
        {f.it ? "change" : "choose"}
      </button>
    </li>
  );
  const rest = links.items.filter((l) => l.id !== "playlist");
  return (
    <>
      <Section title="Up in lights">
        <ul className={r.log}>
          {slot(song, "on the radio")}
          {slot(film, "at the cinema")}
          <li>
            <span className={r.when}>our playlist</span>
            <div>
              <h3>{playlist ? playlist.label : "none yet"}</h3>
              {playlist && <p>{linkHost(playlist.url)}</p>}
            </div>
            <button type="button" className={k.btn} aria-label="Change our playlist" onClick={() => (playlist ? links.edit(playlist) : links.edit({ id: "playlist", label: "our playlist" }))}>
              {playlist ? "change" : "choose"}
            </button>
          </li>
        </ul>
      </Section>
      <Section
        title="All our links"
        action={
          <button type="button" className={`${k.btn} ${k.btnPrimary}`} onClick={() => links.edit()}>
            add a link
          </button>
        }
      >
        {rest.length ? (
          <ul className={r.log}>
            {rest.map((l) => (
              <li key={l.id}>
                <span className={r.when}>{SHELVES.find((x) => x.id === (l.shelf ?? ""))?.label}</span>
                <div>
                  <h3>
                    <a href={safeLink(l.url) || undefined} target="_blank" rel="noopener noreferrer">
                      {l.label}
                    </a>
                  </h3>
                  <p>{l.note || linkHost(l.url)}</p>
                </div>
                <button type="button" className={k.btn} aria-label={`Edit ${l.label}`} onClick={() => links.edit(l)}>
                  edit
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <Nothing>No links yet.</Nothing>
        )}
      </Section>
      {links.ui}
      {song.ui}
      {film.ui}
    </>
  );
}

const BIG = 6 * 1024 * 1024;
const readFile = (f: File) =>
  new Promise<string>((ok, no) => {
    const x = new FileReader();
    x.onload = () => ok(String(x.result));
    x.onerror = () => no(new Error("file"));
    x.readAsDataURL(f);
  });

/** Our own drawings. They go to the private picture store, never into the website. */
function Pictures() {
  const { data, repo, save, remove } = useData();
  const looks = useLooks();
  const dog = useDogSheet();
  const lex = useLexicon();
  const toast = useToast();
  const [busy, setBusy] = useState("");

  const choose = async (e: ChangeEvent<HTMLInputElement>, id: Person | "dog", part: "src" | "parts") => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f || !repo) return;
    if (!/^image\/(png|webp)$/.test(f.type)) return toast("It needs to be a PNG or WebP, so the background can be see-through.");
    if (f.size > BIG) return toast("That's over 6 MB. Try a smaller one.");
    const cell = id === "dog" ? DOG_CELL : CELL;
    setBusy(id);
    try {
      const url = await readFile(f);
      const img = await createImageBitmap(f);
      const want = (cell.w * cell.cols) / (cell.h * cell.rows);
      if (Math.abs(img.width / img.height - want) > 0.02) return toast(`The sheet should be ${cell.cols} poses across and ${cell.rows} down, ${cell.w * cell.cols} by ${cell.h * cell.rows}.`);
      const old = data.artwork.find((a) => (id === "dog" ? a.sheet === "dog" : a.id === id));
      if (part === "parts" && !old) return toast("Add the drawing first, then its colouring-in guide.");
      const src = await repo.keepPicture(url);
      const rec: Artwork = { ...(old ?? { ...BLANK_META, id: id === "dog" ? "ralph" : id, src: "", parts: "", sheet: id === "dog" ? "dog" : "person", title: "" }), [part]: src, ...(part === "src" ? { parts: "" } : {}) } as Artwork;
      if (await save("artwork", rec)) toast(part === "src" ? "Hung up. Have a look outside." : "Now the clothes can be dyed.");
    } catch (err) {
      toast(err instanceof Error ? err.message : "That picture didn't work.");
    } finally {
      setBusy("");
    }
  };
  const row = (id: Person | "dog", name: string) => {
    const art = data.artwork.find((a) => (id === "dog" ? a.sheet === "dog" : a.id === id));
    return (
      <li key={id}>
        <div className={s.easel}>{id === "dog" ? dog ? <DogStill sheet={dog} n={DOG_POSE.sit} size={130} /> : <span>no drawing</span> : <Portrait look={looks[id]} size={150} whole />}</div>
        <h3>{name}</h3>
        <label className={`${k.btn} ${s.file}`}>
          {busy === id ? "hanging it…" : art ? "replace the drawing" : "add a drawing"}
          <input type="file" accept="image/png,image/webp" disabled={!!busy} onChange={(e) => void choose(e, id, "src")} />
        </label>
        {art && id !== "dog" && (
          <label className={`${k.btn} ${s.file}`}>
            {art.parts ? "replace the colouring guide" : "add a colouring guide"}
            <input type="file" accept="image/png,image/webp" disabled={!!busy} onChange={(e) => void choose(e, id, "parts")} />
          </label>
        )}
        {art && (
          <button type="button" className={r.quiet} onClick={() => void remove("artwork", art.id).then((ok) => ok && toast("Taken down.", { label: "Undo", onAction: () => void save("artwork", art) }))}>
            take it down
          </button>
        )}
      </li>
    );
  };
  return (
    <Section title="Our drawings">
      <p className={s.lede}>
        A sheet is one picture with every pose on a grid: {CELL.cols} across and {CELL.rows} down for us, {DOG_CELL.cols} across and {DOG_CELL.rows} down for {lex.dogName}. The colouring guide marks which bits are clothes, so the wardrobe can dye them. Both stay private.
      </p>
      <ul className={s.gallery}>
        {PERSON_IDS.map((p) => row(p, PEOPLE[p].name))}
        {row("dog", lex.dogName)}
      </ul>
    </Section>
  );
}

function Records() {
  const { data, repo, me, reload } = useData();
  const toast = useToast();
  const [step, setStep] = useState("");
  const [file, setFile] = useState<{ records: TownRecords; diff: Comparison } | null>(null);
  const input = useRef<HTMLInputElement>(null);

  const save = async (pictures: boolean) => {
    if (!repo || step) return;
    setStep("gathering everything up");
    try {
      const { records, missing } = await gather(repo, me, pictures, setStep);
      const url = URL.createObjectURL(new Blob([JSON.stringify(records)], { type: "application/json" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = `realville-${todayIso()}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
      const n = Object.values(records.collections).reduce((x, l) => x + (l?.length ?? 0), 0);
      toast(missing ? `Saved ${n} things, but ${missing} ${missing === 1 ? "picture" : "pictures"} couldn't be fetched.` : `Saved ${n} things. It's private, so mind where you put it.`);
    } catch {
      toast("That didn't work. Try again in a moment.");
    } finally {
      setStep("");
    }
  };
  const look = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    const records = readRecords(await f.text());
    if (!records) return toast("That isn't one of our records files.");
    setFile({ records, diff: compare(records, data, me) });
  };
  const restore = async () => {
    if (!repo || !file) return;
    try {
      const { added, failed } = await putBack(repo, file.records, file.diff.missing, me, setStep);
      await reload();
      toast(failed ? `Put back ${added}. ${failed} wouldn't go back.` : `Put back ${added}.`);
      setFile(null);
    } finally {
      setStep("");
    }
  };
  const total = Object.values(data).reduce((n, l) => n + l.length, 0);
  return (
    <>
      <Section title="Take a copy">
        <p className={s.lede}>Everything in town in one file: {total} things at the moment. Keep it somewhere private, because it has all of it in there.</p>
        <div className={k.chips}>
          <button type="button" className={`${k.btn} ${k.btnPrimary}`} disabled={!!step} onClick={() => void save(true)}>
            save it all, with pictures
          </button>
          <button type="button" className={k.btn} disabled={!!step} onClick={() => void save(false)}>
            just the words
          </button>
        </div>
      </Section>
      <Section title="Put things back">
        <p className={s.lede}>Choose a copy, and see what&apos;s in it that isn&apos;t in town any more. Nothing that&apos;s here now gets changed.</p>
        <button type="button" className={k.btn} disabled={!!step} onClick={() => input.current?.click()}>
          choose a copy
        </button>
        <input ref={input} type="file" accept="application/json,.json" hidden onChange={(e) => void look(e)} aria-label="A records file" />
        {file && (
          <div className={s.found}>
            <p>
              Saved on {formatDay(file.records.savedAt)} by {PEOPLE[file.records.savedBy]?.name ?? "somebody"}. {file.diff.here} of its things are still here.{" "}
              {file.diff.missing.length ? `${file.diff.missing.length} are missing.` : "Nothing's missing."}
              {file.diff.theirs > 0 && ` Another ${file.diff.theirs} ${file.diff.theirs === 1 ? "belongs" : "belong"} to ${PEOPLE[PERSON_IDS.find((p) => p !== me)!].name}, who can put ${file.diff.theirs === 1 ? "it" : "them"} back.`}
            </p>
            {file.diff.missing.length > 0 && (
              <button type="button" className={`${k.btn} ${k.btnPrimary}`} disabled={!!step} onClick={() => void restore()}>
                put {file.diff.missing.length === 1 ? "it" : `all ${file.diff.missing.length}`} back
              </button>
            )}
          </div>
        )}
        <p aria-live="polite" className={r.none}>
          {step && `${step}…`}
        </p>
      </Section>
      <p>
        Looking for the photos and memories? They&apos;re in <Link href="/kerrie/archives">the archives</Link>.
      </p>
    </>
  );
}

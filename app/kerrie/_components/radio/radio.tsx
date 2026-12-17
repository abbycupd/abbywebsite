"use client";

import { useMemo, useState } from "react";
import k from "../../kerrie.module.css";
import lb from "../logbook/logbook.module.css";
import r from "./radio.module.css";
import { SectionHeader } from "../section-header";
import { useToast } from "../providers";
import { StarIcon } from "../icons";
import { useFeature } from "../rooms/use-feature";
import { BLANK_META, RecordEditor, type FieldSpec } from "../logbook/kit";
import { useCollection, useData } from "../../_lib/store";
import { useLexicon } from "../../_lib/lexicon";
import { linkHost, playerFor, safeLink } from "../../_lib/links";
import { PEOPLE, PERSON_IDS, type Person, type SharedLink, type Song } from "../../_lib/types";
import { cx, formatDay, hashString, monthLabel, newId, plural, todayIso } from "../../_lib/util";

const INK = "#3b2b22";
const LABELS = ["#c4553f", "#d8a748", "#7fa3a0", "#6b4a7a", "#d9799e", "#5d7859"];

/** A record whose label colour comes from its title, so a song always looks the same. */
function Record({ song, spinning = false, size = 200 }: { song?: Pick<Song, "title" | "artist">; spinning?: boolean; size?: number }) {
  const c = song ? LABELS[hashString(song.title + song.artist) % LABELS.length] : "#d8ccb2";
  return (
    <svg viewBox="-104 -104 208 208" width={size} height={size} aria-hidden="true" className={cx(r.record, spinning && r.spinning)}>
      {song ? (
        <g>
          <circle r={100} fill="#262427" stroke={INK} strokeWidth={4} />
          {[88, 78, 69, 60, 51].map((x) => (
            <circle key={x} r={x} fill="none" stroke="rgba(255,255,255,.1)" strokeWidth={1.6} />
          ))}
          <path d="M-70 -50A86 86 0 0 1 -30 -80M70 50A86 86 0 0 1 30 80" stroke="rgba(255,255,255,.34)" strokeWidth={5} strokeLinecap="round" fill="none" />
          <circle r={38} fill={c} stroke={INK} strokeWidth={3} />
          <path d="M-22 -12h44M-18 14h36M-12 22h24" stroke="#fbf6ec" strokeWidth={3.4} strokeLinecap="round" />
          <circle r={5} fill="#fbf6ec" stroke={INK} strokeWidth={2.4} />
        </g>
      ) : (
        <g>
          <circle r={96} fill="#4a4448" stroke={INK} strokeWidth={4} />
          <circle r={96} fill="none" stroke="#b7ad9b" strokeWidth={5} strokeDasharray="3 9" />
          <circle r={5} fill="#fbf6ec" stroke={INK} strokeWidth={2.4} />
        </g>
      )}
    </svg>
  );
}

function Deck({ who, song, mine, onAdd, onEdit, onStar }: { who: Person; song?: Song; mine: boolean; onAdd: () => void; onEdit: (s: Song) => void; onStar: (s: Song) => void }) {
  const [open, setOpen] = useState(false);
  const player = song ? playerFor(song.url) : null;
  return (
    <section className={r.deck} aria-label={`${PEOPLE[who].name}'s banger of the day`}>
      <div className={r.plinth}>
        <Record song={song} spinning={!!song} />
        <svg viewBox="0 0 60 150" className={cx(r.arm, song && r.armOn)} aria-hidden="true">
          <circle cx={42} cy={18} r={13} fill="#b7ad9b" stroke={INK} strokeWidth={3} />
          <path d="M42 18L36 100l-14 26" stroke={INK} strokeWidth={7} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M42 18L36 100l-14 26" stroke="#e8dcc5" strokeWidth={3} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M26 118l-14 20 10 5 12-20z" fill="#c4553f" stroke={INK} strokeWidth={2.6} strokeLinejoin="round" />
        </svg>
        <span className={r.plate}>{PEOPLE[who].name}</span>
      </div>
      {song ? (
        <div className={r.sleeve}>
          <h3>{song.title}</h3>
          <p className={r.artist}>{song.artist}</p>
          {song.note && <p className={r.said}>“{song.note}”</p>}
          <div className={r.sleeveRow}>
            {safeLink(song.url) && (
              <a className={k.btn} href={safeLink(song.url)} target="_blank" rel="noreferrer noopener">
                Play it on {linkHost(safeLink(song.url))}
              </a>
            )}
            {player && (
              <button type="button" className={k.btn} onClick={() => setOpen((v) => !v)} aria-expanded={open}>
                {open ? "Put it away" : "Play it here"}
              </button>
            )}
            <button type="button" className={`${k.iconBtn} ${k.btnGhost}`} onClick={() => onStar(song)} aria-pressed={song.favourite} aria-label={song.favourite ? "Not a favourite any more" : "Make it a favourite"}>
              <StarIcon filled={song.favourite} size={22} />
            </button>
            {mine && (
              <button type="button" className={r.change} onClick={() => onEdit(song)}>
                change it
              </button>
            )}
          </div>
          {open && player && <iframe className={r.player} src={player.src} height={player.tall ? 320 : 152} title={`${song.title} by ${song.artist}`} loading="lazy" allow="encrypted-media; clipboard-write" referrerPolicy="no-referrer" sandbox="allow-scripts allow-same-origin allow-popups" />}
        </div>
      ) : mine ? (
        <div className={r.sleeve}>
          <p className={r.waiting}>The deck&apos;s empty and it&apos;s your go.</p>
          <button type="button" className={`${k.btn} ${k.btnPrimary}`} onClick={onAdd}>
            Put something on
          </button>
        </div>
      ) : (
        <p className={cx(r.sleeve, r.waiting)}>Nothing from {PEOPLE[who].name} yet today.</p>
      )}
    </section>
  );
}

type Draft = Omit<Song, "createdAt" | "updatedAt" | "createdBy" | "updatedBy">;
type LinkDraft = { id: string; label: string; url: string; note: string };

const songFields: FieldSpec[] = [
  { kind: "row", fields: [
    { key: "title", kind: "text", label: "what is it?", required: true, placeholder: "Kettle's On" },
    { key: "artist", kind: "text", label: "who by?", required: true, placeholder: "The Damp Coats" },
  ] },
  { key: "url", kind: "text", label: "a link to it", max: 400, placeholder: "https://…", hint: "Spotify, Apple Music and YouTube links can be played here too." },
  { key: "note", kind: "textarea", label: "why today?", max: 240, placeholder: "Best bit's at 2:14." },
];
const listFields: FieldSpec[] = [
  { key: "label", kind: "text", label: "what's it called?", required: true, max: 60, placeholder: "Car songs, loud" },
  { key: "url", kind: "text", label: "link", required: true, max: 400, placeholder: "https://…" },
];

export function Radio() {
  const { me } = useData();
  const lex = useLexicon();
  const { items, save, remove } = useCollection("songs");
  const { items: links, save: saveLink } = useCollection("links");
  const toast = useToast();
  const [editing, setEditing] = useState<Draft | null>(null);
  const [list, setList] = useState<LinkDraft | null>(null);
  const [only, setOnly] = useState<"all" | "fav" | Person>("all");
  const [tuned, setTuned] = useState(false);

  const today = todayIso();
  const playlist = links.find((l) => l.id === "playlist");
  const on = (p: Person, date = today) => items.find((x) => x.person === p && x.date === date);
  const past = useMemo(
    () =>
      items
        .filter((x) => x.date < today)
        .filter((x) => only === "all" || (only === "fav" ? x.favourite : x.person === only))
        .sort((a, b) => b.date.localeCompare(a.date) || a.person.localeCompare(b.person)),
    [items, only, today],
  );
  const months = useMemo(() => {
    const m = new Map<string, Song[]>();
    for (const x of past) m.set(x.date.slice(0, 7), [...(m.get(x.date.slice(0, 7)) ?? []), x]);
    return Array.from(m);
  }, [past]);

  /** Days in a row, up to today, with at least one song. */
  const streak = useMemo(() => {
    const days = new Set(items.map((x) => x.date));
    const d = new Date();
    const iso = () => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    if (!days.has(iso())) d.setDate(d.getDate() - 1);
    let n = 0;
    while (days.has(iso())) {
      n++;
      d.setDate(d.getDate() - 1);
    }
    return n;
  }, [items]);

  const start = () => setEditing({ id: "", title: "", artist: "", url: "", date: today, person: me, note: "", favourite: false, monthPick: false });

  const onSave = async (d: Draft) => {
    if (d.url.trim() && !safeLink(d.url)) return toast("That link doesn't look right.");
    // One each a day: a second go changes the first.
    const existing = (d.id ? items.find((x) => x.id === d.id) : undefined) ?? on(d.person, d.date);
    const rec: Song = { ...(existing ?? { ...BLANK_META, id: newId("song-") }), ...d, id: existing?.id ?? newId("song-"), title: d.title.trim(), artist: d.artist.trim(), url: safeLink(d.url) };
    if (await save(rec)) {
      setEditing(null);
      toast(existing ? "Changed the record." : "And that's on air.");
    }
  };
  const star = (x: Song) => void save({ ...x, favourite: !x.favourite }, { touch: false });
  /** One banger of the month: crowning one uncrowns the last. */
  const crown = async (x: Song) => {
    const rest = items.filter((y) => y.monthPick && y.id !== x.id && y.date.slice(0, 7) === x.date.slice(0, 7)).map((y) => ({ ...y, monthPick: false }));
    if (await save([...rest, { ...x, monthPick: !x.monthPick }], { touch: false })) toast(x.monthPick ? "Crown returned." : `Banger of ${monthLabel(x.date)}.`);
  };
  const saveList = async (d: LinkDraft) => {
    const url = safeLink(d.url);
    if (!url) return toast("That link doesn't look right.");
    const rec: SharedLink = { ...(playlist ?? BLANK_META), id: "playlist", label: d.label.trim(), url, note: "" };
    if (await saveLink(rec)) {
      setList(null);
      toast("Tuned in.");
    }
  };
  const player = playlist ? playerFor(playlist.url) : null;

  return (
    <div className={cx(lb.page, r.page)}>
      <SectionHeader title={`${lex.townName} radio`} place="radio" meta={streak > 1 ? `${streak} days on air` : plural(items.length, "banger")} />
      <main id="main" className={lb.wrap}>
        <h2 className={r.today}>
          banger of the day <small>{formatDay(today)}</small>
        </h2>
        <div className={r.desk}>
          {PERSON_IDS.map((p) => (
            <Deck key={p} who={p} song={on(p)} mine={p === me} onAdd={start} onEdit={setEditing} onStar={star} />
          ))}
        </div>

        <Featured />

        {/* the shared playlist, on tape */}
        <section className={r.tapeRow} aria-label="Our playlist">
          <svg viewBox="0 0 240 150" className={r.tape} aria-hidden="true">
            <path d="M10 6h220q6 0 6 6v126q0 6-6 6H10q-6 0-6-6V12q0-6 6-6z" fill="#33465b" stroke={INK} strokeWidth={4} />
            <path d="M22 18h196v76H22z" fill="#fbf6ec" stroke={INK} strokeWidth={2.6} />
            <path d="M22 18h196v10H22zM22 84h196v10H22z" fill="#d9799e" stroke={INK} strokeWidth={2} />
            <path d="M62 56h116v22H62z" fill="#2b2a2c" stroke={INK} strokeWidth={2.6} />
            {[78, 162].map((x) => (
              <g key={x}>
                <circle cx={x} cy={67} r={14} fill="#e8dcc5" stroke={INK} strokeWidth={2.6} />
                <path d={`M${x - 8} 67h16M${x} 59v16`} stroke={INK} strokeWidth={3} />
              </g>
            ))}
            <path d="M56 144l10-34h108l10 34z" fill="#28384a" stroke={INK} strokeWidth={2.6} />
            <text x={120} y={48} textAnchor="middle" style={{ fontFamily: "var(--k-font-hand), cursive" }} fontSize={Math.min(22, 330 / Math.max(8, (playlist?.label ?? "our playlist").length))} fontWeight={700} fill={INK}>
              {playlist?.label ?? "our playlist"}
            </text>
          </svg>
          <div>
            <h2 className={r.h2}>our playlist</h2>
            {playlist ? (
              <>
                <p>Always on, always ours. Opens in {linkHost(playlist.url)}.</p>
                <div className={r.sleeveRow}>
                  <a className={`${k.btn} ${k.btnPrimary}`} href={safeLink(playlist.url)} target="_blank" rel="noreferrer noopener">
                    Open it
                  </a>
                  {player && (
                    <button type="button" className={k.btn} onClick={() => setTuned((v) => !v)} aria-expanded={tuned}>
                      {tuned ? "Put it away" : "Play it here"}
                    </button>
                  )}
                  <button type="button" className={r.change} onClick={() => setList({ id: "playlist", label: playlist.label, url: playlist.url, note: "" })}>
                    change the tape
                  </button>
                </div>
              </>
            ) : (
              <>
                <p>No tape in yet. Paste a link to the playlist we share.</p>
                <button type="button" className={k.btn} onClick={() => setList({ id: "playlist", label: "", url: "", note: "" })}>
                  Put a tape in
                </button>
              </>
            )}
          </div>
          {tuned && player && <iframe className={cx(r.player, r.playerWide)} src={player.src} height={352} title="Our playlist" loading="lazy" allow="encrypted-media; clipboard-write" referrerPolicy="no-referrer" sandbox="allow-scripts allow-same-origin allow-popups" />}
        </section>

        {/* the log */}
        <section aria-labelledby="rd-log">
          <div className={r.logHead}>
            <h2 id="rd-log" className={r.h2}>
              previously on air
            </h2>
            <div className={k.chips} role="group" aria-label="Show">
              {([["all", "everything"], ["fav", "favourites"], ["abby", PEOPLE.abby.name], ["kerrie", PEOPLE.kerrie.name]] as const).map(([id, label]) => (
                <button key={id} type="button" className={k.chip} aria-pressed={only === id} onClick={() => setOnly(id)}>
                  {label}
                </button>
              ))}
            </div>
          </div>
          {months.length === 0 && <p className={lb.empty}>{only === "all" ? "Dead air so far." : "Nothing here yet."}</p>}
          {months.map(([m, songs]) => {
            const best = items.find((x) => x.monthPick && x.date.startsWith(m));
            return (
              <div key={m} className={r.month}>
                <h3>
                  {monthLabel(`${m}-01`)}
                  {best && (
                    <span className={r.best}>
                      banger of the month: {best.title}, {best.artist}
                    </span>
                  )}
                </h3>
                <ol>
                  {songs.map((x) => (
                    <li key={x.id} className={cx(x.monthPick && r.crowned)}>
                      <Record song={x} size={44} />
                      <span className={r.what}>
                        <b>{x.title}</b> <span>{x.artist}</span>
                        {x.note && <small>{x.note}</small>}
                      </span>
                      <span className={r.when}>
                        {PEOPLE[x.person].name}, {formatDay(x.date, { short: true })}
                      </span>
                      <span className={r.tools}>
                        {safeLink(x.url) && (
                          <a href={safeLink(x.url)} target="_blank" rel="noreferrer noopener">
                            play<span className={k.srOnly}> {x.title}</span>
                          </a>
                        )}
                        <button type="button" onClick={() => void crown(x)} aria-pressed={x.monthPick} aria-label={`${x.title}: banger of the month`} title="banger of the month">
                          <svg viewBox="0 0 28 24" width={24} height={21} aria-hidden="true">
                            <path d="M3 20h22l2-14-7 6-6-9-6 9-7-6z" fill={x.monthPick ? "#d8a748" : "none"} stroke="currentColor" strokeWidth={2.2} strokeLinejoin="round" />
                          </svg>
                        </button>
                        <button type="button" onClick={() => star(x)} aria-pressed={x.favourite} aria-label={`${x.title}: favourite`}>
                          <StarIcon filled={x.favourite} size={20} />
                        </button>
                        {x.person === me && (
                          <button type="button" onClick={() => setEditing(x)} aria-label={`Edit ${x.title}`}>
                            edit
                          </button>
                        )}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            );
          })}
        </section>
      </main>

      <RecordEditor<Draft>
        open={!!editing}
        title={editing?.id ? "Change the record" : "Your banger of the day"}
        initial={editing ?? ({} as Draft)}
        fields={songFields}
        submitLabel={editing?.id ? "Save" : "Put it on air"}
        deleteLabel="Take it off air"
        onSave={(d) => void onSave(d)}
        onDelete={
          editing?.id
            ? async () => {
                const rec = items.find((x) => x.id === editing.id);
                if (rec && (await remove(rec.id))) {
                  setEditing(null);
                  toast("Off air.", { label: "Undo", onAction: () => void save(rec) });
                }
              }
            : undefined
        }
        onClose={() => setEditing(null)}
      />
      <RecordEditor<LinkDraft> open={!!list} title="Our playlist" initial={list ?? ({} as LinkDraft)} fields={listFields} submitLabel="Put it in" onSave={(d) => void saveList(d)} onClose={() => setList(null)} />
    </div>
  );
}

/** The song in the window. It belongs to the station, not to anyone's day. */
function Featured() {
  const { it, ui, change } = useFeature("song");
  const [open, setOpen] = useState(false);
  const url = it ? safeLink(it.url) : "";
  const player = url ? playerFor(url) : null;
  return (
    <section className={r.tapeRow} aria-label="The featured song">
      <Record song={it && { title: it.title, artist: it.by }} size={150} />
      <div>
        <h2 className={r.h2}>in the window</h2>
        {it ? (
          <>
            <p className={r.featured}>
              <strong>{it.title}</strong>
              {it.by && <> by {it.by}</>}
            </p>
            {it.note && <p>{it.note}</p>}
          </>
        ) : (
          <p>No featured song at the moment.</p>
        )}
        <div className={r.sleeveRow}>
          {url && (
            <a className={k.btn} href={url} target="_blank" rel="noreferrer noopener">
              Play it on {linkHost(url)}
            </a>
          )}
          {player && (
            <button type="button" className={k.btn} onClick={() => setOpen((v) => !v)} aria-expanded={open}>
              {open ? "Put it away" : "Play it here"}
            </button>
          )}
          <button type="button" className={r.change} onClick={change}>
            {it ? "change it" : "choose one"}
          </button>
        </div>
        {open && player && it && <iframe className={r.player} src={player.src} height={player.tall ? 320 : 152} title={it.title} loading="lazy" allow="encrypted-media; clipboard-write" referrerPolicy="no-referrer" sandbox="allow-scripts allow-same-origin allow-popups" />}
      </div>
      {ui}
    </section>
  );
}

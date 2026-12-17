"use client";

import { useState } from "react";
import k from "../../kerrie.module.css";
import r from "../rooms/rooms.module.css";
import s from "./travel.module.css";
import { Nothing, Room, Section, Spot, line, range } from "../rooms/room";
import { useLedger } from "../rooms/use-ledger";
import { Passport } from "../rooms/stamps";
import { PhotoView } from "../photo";
import { StarIcon } from "../icons";
import { useToast } from "../providers";
import { linkHost, safeLink } from "../../_lib/links";
import { useLexicon } from "../../_lib/lexicon";
import type { Trip } from "../../_lib/types";
import { cx, formatDay, hashString, parseDay, todayIso } from "../../_lib/util";

const POSTER = [
  ["#6f8ea6", "#f3db8c", "#5d7859"],
  ["#e8a98f", "#fbf6ec", "#8a3b4a"],
  ["#d8a748", "#c4553f", "#33465b"],
  ["#93a98a", "#f6eddc", "#2f5a4e"],
];
const days = (iso: string) => Math.round(((parseDay(iso)?.getTime() ?? 0) - (parseDay(todayIso())?.getTime() ?? 0)) / 86400000);
const when = (t: Trip) => (t.from ? (t.to && t.to !== t.from ? `${formatDay(t.from)} to ${formatDay(t.to)}` : formatDay(t.from)) : "");

/** A poster for somewhere we'd like to go: hills, towers or sea, from the name. */
function Poster({ t }: { t: Trip }) {
  const h = hashString(t.place);
  const [sky, sun, land] = POSTER[h % POSTER.length];
  const kind = (h >> 4) % 3;
  return (
    <svg viewBox="0 0 160 130" aria-hidden="true" {...line}>
      <rect width={160} height={130} fill={sky} stroke="none" />
      <circle cx={40 + (h % 80)} cy={40} r={18} fill={sun} />
      {kind === 0 && <path d="M-4 134V96l38-40 24 26 30-44 42 54 34-18v60z" fill={land} />}
      {kind === 1 && <path d="M-4 134V88h22V62h20v26h14V44l14-18 14 18v44h16V66h24v22h12V76h20v12h16v46z" fill={land} />}
      {kind === 2 && (
        <>
          <path d="M-4 134V84h170v50z" fill={land} />
          <path d="M14 100q10-8 20 0t20 0M84 112q10-8 20 0t20 0" fill="none" stroke="#fbf6ec" />
          <path d="M96 84V40l26 36H96M96 84l-18-8 18-28M74 84h56l-8 12H82z" fill="#fbf6ec" />
        </>
      )}
    </svg>
  );
}

export function Travel() {
  const lex = useLexicon();
  const toast = useToast();
  const [spin, setSpin] = useState(0);
  const [tip, setTip] = useState("");
  const trips = useLedger<"trips">("trips", {
    prefix: "trip-",
    blank: () => ({ id: "", place: "", country: "", status: "want", from: "", to: "", ideas: "", notes: "", url: "", favourite: false, photos: [] }),
    fields: [
      { kind: "row", fields: [{ key: "place", kind: "text", label: "where?", required: true, max: 60 }, { key: "country", kind: "text", label: "country", max: 60 }] },
      { key: "status", kind: "choice", label: "which pile?", options: [{ id: "want", label: "one day" }, { id: "planned", label: "booked or planned" }, { id: "been", label: "been" }] },
      { kind: "row", fields: [{ key: "from", kind: "date", label: "from" }, { key: "to", kind: "date", label: "to" }] },
      { key: "ideas", kind: "textarea", label: "things to do there" },
      { key: "notes", kind: "textarea", label: "how it was" },
      { key: "url", kind: "text", label: "a link", max: 400, placeholder: "https://" },
      { key: "favourite", kind: "toggle", label: "a favourite" },
      { kind: "photos", max: 8 },
    ],
    titles: ["A new trip", "Change the trip"],
    saved: ["Filed.", "Changed."],
    tidy: (d) => (d.from && d.to && d.to < d.from ? "You'd be back before you left." : d),
  });
  const links = useLedger<"links">("links", {
    prefix: "link-",
    blank: () => ({ id: "", label: "", url: "", note: "", shelf: "travel" }),
    fields: [
      { key: "label", kind: "text", label: "what is it?", required: true, max: 60 },
      { key: "url", kind: "text", label: "where is it?", required: true, max: 400, placeholder: "https://" },
      { key: "note", kind: "text", label: "a word about it", max: 90 },
    ],
    titles: ["Pin up a link", "Change the link"],
    saved: ["Pinned.", "Changed."],
  });
  const of = (st: Trip["status"]) => trips.items.filter((t) => t.status === st);
  const next = of("planned").sort((a, b) => (a.from || "9").localeCompare(b.from || "9"));
  const want = of("want");
  const been = of("been").sort((a, b) => b.from.localeCompare(a.from));
  const pinned = links.items.filter((l) => l.shelf === "travel");

  const spinGlobe = () => {
    setSpin((n) => n + 1);
    if (!want.length) return toast("The globe needs somewhere on the wishlist to land on.");
    const others = want.filter((t) => t.place !== tip);
    const pick = (others.length ? others : want)[Math.floor(Math.random() * (others.length || want.length))];
    setTimeout(() => setTip(pick.place), 900);
  };

  return (
    <Room
      title="the travel agency" place="travel"
      meta={next[0]?.from ? (days(next[0].from) > 0 ? `${days(next[0].from)} days to ${next[0].place}` : `off to ${next[0].place}`) : undefined}
      scene={
        <svg viewBox="0 0 1100 360" preserveAspectRatio="xMidYMax slice" role="group" aria-label="A travel agent's desk with a globe, a suitcase and posters">
          <rect width={1100} height={360} fill="#d8b98a" />
          <rect y={250} width={1100} height={110} fill="#9c6f47" />
          <path d="M0 250h1100" stroke="#3b2b22" strokeWidth={4} />
          {range(5).map((i) => (
            <path key={i} d={`M${i * 240 + 40} 252l-60 108`} stroke="rgba(59,43,34,.25)" strokeWidth={2.4} />
          ))}
          {/* the board of clocks and posters on the back wall */}
          {[0, 1, 2].map((i) => {
            const t = want[i];
            const [a, b, c] = POSTER[i];
            return (
              <g key={i} transform={`translate(${36 + i * 132} 34) rotate(${[-1.5, 1, -0.6][i]})`} {...line}>
                <path d="M0 0h118v150H0z" fill={a} />
                <circle cx={80} cy={42} r={16} fill={b} strokeWidth={2} />
                <path d={["M0 150V100l34-34 26 28 30-40 28 40v56z", "M0 150v-40h20V80h18v30h16V66l10-14 10 14v44h44v40z", "M0 150v-42h118v42z"][i]} fill={c} strokeWidth={2} />
                <rect y={118} width={118} height={32} fill="#fbf6ec" strokeWidth={2} />
                <text x={59} y={140} textAnchor="middle" stroke="none" fill="#3b2b22" style={{ fontFamily: "var(--k-font-hand), cursive", fontWeight: 700, fontSize: t ? Math.min(23, 210 / t.place.length) : 20 }}>
                  {t?.place ?? "somewhere"}
                </text>
              </g>
            );
          })}
          <g {...line}>
            {["here", "there", "nowhere"].map((t, i) => (
              <g key={t} transform={`translate(${572 + i * 92} 78)`}>
                <circle r={30} fill="#fbf6ec" />
                <path d={["M0 0v-18M0 0l10 6", "M0 0l-14-8M0 0l4 14", "M0 0l18 2M0 0l-6-13"][i]} strokeWidth={3} />
                <text y={54} textAnchor="middle" stroke="none" fill="#3b2b22" style={{ fontFamily: "var(--k-font-hand), cursive", fontSize: 21 }}>
                  {t}
                </text>
              </g>
            ))}
            <path d="M850 40h190v150H850z" fill="#cddbdc" />
            <path d="M850 150c30-22 60-20 90-6s60 4 100-12v58H850z" fill="#93a98a" strokeWidth={2} />
            <g className={s.plane}>
              <path d="M872 78l44 4 12-18h10l-4 20 22 4-22 5 4 14h-10l-12-14-44 0z" fill="#fbf6ec" strokeWidth={2} />
            </g>
            <path d="M945 40v150M850 115h190" strokeWidth={5} stroke="#7d5034" />
            <path d="M850 40h190v150H850z" fill="none" strokeWidth={8} stroke="#7d5034" />
          </g>
          {/* the desk */}
          <g {...line}>
            <path d="M300 356V262h520v94z" fill="#7d5034" />
            <path d="M280 262h560v-18H280z" fill="#b98a5e" />
            <path d="M340 282h130v58H340zM650 282h130v58H650z" fill="none" stroke="rgba(0,0,0,.35)" />
            <path d="M620 244c0-8 60-8 60 0zM628 238l-6-26h60l-8 26z" fill="#c4553f" />
            <path d="M716 244v-8h92v8zM722 236v-8h84v8z" fill="#f6eddc" strokeWidth={2} />
          </g>
          <Spot label={want.length ? "Spin the globe to pick somewhere from the wishlist" : "Spin the globe"} onPress={spinGlobe}>
            <path d="M470 244h52l-10-14h-32z" fill="#583622" {...line} />
            <path d="M538 126a62 62 0 0 1-42 104" stroke="#d8a748" strokeWidth={7} fill="none" />
            <g clipPath="url(#globe)">
              <circle cx={496} cy={170} r={52} fill="#6f8ea6" />
              <g key={spin} className={spin ? s.spin : undefined}>
                {[0, 160].map((x) => (
                  <path key={x} transform={`translate(${x} 0)`} d="M452 140c14-12 30-8 32 4s-12 14-8 26-14 16-20 4-14-20-4-34zM506 150c12-6 30 0 30 12s-14 8-12 22-18 14-20 0-10-28 2-34zM570 132c16-4 24 8 18 18s-24 10-30 0 2-16 12-18zM574 186c12-4 22 6 14 14s-26-8-14-14z" fill="#93a98a" stroke="#3b2b22" strokeWidth={2} />
                ))}
              </g>
            </g>
            <clipPath id="globe">
              <circle cx={496} cy={170} r={52} />
            </clipPath>
            <circle cx={496} cy={170} r={52} fill="none" {...line} strokeWidth={3} />
            <path d="M470 142q8-14 22-16" stroke="#fbf6ec" strokeWidth={4} fill="none" strokeLinecap="round" />
          </Spot>
          <Spot label="Pack a suitcase: add a trip" onPress={() => trips.edit()}>
            <path d="M100 348v-88h150v88z" fill="#a9553f" {...line} />
            <path d="M148 260v-18h54v18" fill="none" {...line} strokeWidth={7} />
            <path d="M126 260v88M224 260v88" stroke="#583622" strokeWidth={8} />
            <path d="M150 290l30-8 6 22-30 8z" fill="#f3db8c" {...line} strokeWidth={2} />
            <circle cx={206} cy={324} r={12} fill="#a9c1c8" {...line} strokeWidth={2} />
          </Spot>
          <path d="M908 348h110l8-72h-126z" fill="#5d7859" {...line} />
          <path d="M960 276c-30-40-50-30-58-60 30-4 44 12 56 34-6-40 6-60 24-78 14 30 4 56-8 80 14-22 32-30 56-26-12 30-38 30-56 50z" fill="#6f8f5f" {...line} />
        </svg>
      }
    >
      {tip && (
        <p className={s.tip} aria-live="polite">
          The globe says <strong>{tip}</strong>.
        </p>
      )}
      <Section
        title="Next up"
        action={
          <button type="button" className={`${k.btn} ${k.btnPrimary}`} onClick={() => trips.edit({ status: "planned" })}>
            plan a trip
          </button>
        }
      >
        {next.length ? (
          <ul className={s.tickets}>
            {next.map((t) => {
              const n = t.from ? days(t.from) : null;
              const back = t.to ? days(t.to) : n;
              return (
                <li key={t.id}>
                  <div>
                    <h3>
                      {t.place}
                      {t.country && <small>{t.country}</small>}
                    </h3>
                    <p>{when(t) || "no dates yet"}</p>
                    {t.ideas && <p className={s.ideas}>{t.ideas}</p>}
                    <p className={s.row}>
                      <button type="button" className={r.quiet} onClick={() => trips.edit(t)}>
                        edit
                      </button>
                      {safeLink(t.url) && (
                        <a href={safeLink(t.url)} target="_blank" rel="noopener noreferrer">
                          {linkHost(t.url)}
                        </a>
                      )}
                      {back !== null && back < 0 && (
                        <button type="button" className={k.btn} onClick={() => void trips.save({ ...t, status: "been" }).then((ok) => ok && toast("Stamped. How was it?", { label: "Write it up", onAction: () => trips.edit({ ...t, status: "been" }) }))}>
                          we went: stamp it
                        </button>
                      )}
                    </p>
                  </div>
                  <span className={s.stub}>{n === null ? "soon" : n > 0 ? <><b>{n}</b> {n === 1 ? "day" : "days"}</> : back !== null && back >= 0 ? "now!" : "back"}</span>
                </li>
              );
            })}
          </ul>
        ) : (
          <Nothing>Nothing booked. Spin the globe.</Nothing>
        )}
      </Section>

      <Section
        title="One day"
        action={
          <button type="button" className={k.btn} onClick={() => trips.edit()}>
            add somewhere
          </button>
        }
      >
        {want.length ? (
          <ul className={s.posters}>
            {want.map((t) => (
              <li key={t.id}>
                <button type="button" onClick={() => trips.edit(t)} aria-label={`${t.place}${t.country ? `, ${t.country}` : ""}. Edit`}>
                  <Poster t={t} />
                  <strong>{t.place}</strong>
                  <span>{t.country}</span>
                  {t.ideas && <small>{t.ideas}</small>}
                  {t.favourite && <StarIcon size={18} filled />}
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <Nothing>No wishes pinned up yet. {lex.farCity} doesn&apos;t count, the coach goes there.</Nothing>
        )}
      </Section>

      <Section title="The passport">
        <Passport title="Been" stamps={been.map((t) => ({ id: t.id, title: t.place, sub: t.country, date: t.from }))} none="No stamps yet. Mark a trip as been and it gets one." />
      </Section>

      {been.length > 0 && (
        <Section title="How it was">
          <ul className={r.log}>
            {been.map((t) => (
              <li key={t.id}>
                <span className={r.when}>{when(t) || "sometime"}</span>
                <div>
                  <h3>
                    {t.place} {t.favourite && <StarIcon size={17} filled />}
                  </h3>
                  {t.notes && <p>{t.notes}</p>}
                  {t.photos.length > 0 && (
                    <div className={r.prints}>
                      {t.photos.map((p) => (
                        <PhotoView key={p.id} photo={p} className={r.print} />
                      ))}
                    </div>
                  )}
                </div>
                <button type="button" className={r.quiet} aria-label={`Edit ${t.place}`} onClick={() => trips.edit(t)}>
                  edit
                </button>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section
        title="Handy links"
        action={
          <button type="button" className={k.btn} onClick={() => links.edit()}>
            pin one up
          </button>
        }
      >
        {pinned.length ? (
          <ul className={cx(r.log)}>
            {pinned.map((l) => (
              <li key={l.id}>
                <span className={r.when}>{linkHost(l.url)}</span>
                <div>
                  <h3>
                    <a href={safeLink(l.url) || undefined} target="_blank" rel="noopener noreferrer">
                      {l.label}
                    </a>
                  </h3>
                  {l.note && <p>{l.note}</p>}
                </div>
                <button type="button" className={r.quiet} aria-label={`Edit ${l.label}`} onClick={() => links.edit(l)}>
                  edit
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <Nothing>Nothing pinned up.</Nothing>
        )}
      </Section>
      {trips.ui}
      {links.ui}
    </Room>
  );
}

"use client";

import { useState } from "react";
import k from "../../kerrie.module.css";
import r from "../rooms/rooms.module.css";
import s from "./surf.module.css";
import { Nothing, Room, Section, Spot, line, range } from "../rooms/room";
import { useLedger } from "../rooms/use-ledger";
import { Passport } from "../rooms/stamps";
import { Dog, Someone } from "../rooms/us";
import { useLooks } from "../town/wardrobe";
import { ScorePair } from "../logbook/kit";
import { PhotoView } from "../photo";
import { StarIcon } from "../icons";
import { useLexicon } from "../../_lib/lexicon";
import { useEstablishments } from "../../_lib/use-establishments";
import type { Beach, Dip } from "../../_lib/types";
import { formatDay, todayIso } from "../../_lib/util";

const KIND = { swim: "a swim", walk: "a walk", visit: "a wander" };

export function Surf() {
  const lex = useLexicon();
  const looks = useLooks();
  const cafes = useEstablishments();
  const [splash, setSplash] = useState(0);

  const beaches = useLedger<"beaches">("beaches", {
    prefix: "beach-",
    blank: () => ({ id: "", name: "", location: "", status: "want", favourite: false, scoreAbby: null, scoreKerrie: null, notes: "", photos: [] }),
    fields: [
      { key: "name", kind: "text", label: "which beach?", required: true, max: 60 },
      { key: "location", kind: "text", label: "whereabouts", max: 80 },
      { key: "status", kind: "choice", label: "been?", options: [{ id: "been", label: "been" }, { id: "want", label: "want to go" }] },
      { kind: "scores" },
      { key: "favourite", kind: "toggle", label: "a favourite" },
      { key: "notes", kind: "textarea", label: "notes" },
      { kind: "photos", max: 6 },
    ],
    titles: ["Add a beach", "Change the beach"],
    saved: ["On the map behind the till.", "Changed."],
    gone: "Washed away.",
  });
  const dips = useLedger<"dips">("dips", {
    prefix: "dip-",
    blank: () => ({ id: "", kind: "swim", beachId: "", title: "", date: todayIso(), km: null, degrees: null, establishmentId: "", notes: "", photos: [] }),
    fields: [
      { key: "kind", kind: "choice", label: "what was it?", options: [{ id: "swim", label: "a swim" }, { id: "walk", label: "a walk" }, { id: "visit", label: "just the beach" }] },
      { key: "beachId", kind: "select", label: "where?", options: [{ id: "", label: "somewhere else (name it below)" }, ...beaches.items.map((b) => ({ id: b.id, label: b.name }))] },
      { key: "title", kind: "text", label: "or a name for it", max: 80 },
      { key: "date", kind: "date", label: "when?" },
      { kind: "row", fields: [{ key: "km", kind: "number", label: "how far, in km", step: 0.1 }, { key: "degrees", kind: "number", label: "how cold was the water, in °C", step: 0.5 }] },
      { key: "establishmentId", kind: "select", label: "coffee afterwards?", options: [{ id: "", label: "no, or not written down" }, ...cafes.items.map((e) => ({ id: e.id, label: e.name }))] },
      { key: "notes", kind: "textarea", label: "how was it?" },
      { kind: "photos", max: 6 },
    ],
    titles: ["Write it in the log", "Change the log"],
    saved: ["In the log.", "Changed."],
    gone: "Rubbed out.",
    tidy: (d) => (d.beachId || d.title.trim() ? d : "Where was it?"),
  });

  // A swim at a beach means we've been there.
  const beenTo = (b: Beach) => b.status === "been" || dips.items.some((d) => d.beachId === b.id);
  const firstAt = (b: Beach) => dips.items.filter((d) => d.beachId === b.id && d.date).map((d) => d.date).sort()[0] ?? "";
  const been = beaches.items.filter(beenTo).sort((a, b) => Number(b.favourite) - Number(a.favourite) || a.name.localeCompare(b.name));
  const want = beaches.items.filter((b) => !beenTo(b));
  const log = [...dips.items].sort((a, b) => b.date.localeCompare(a.date));
  const swims = dips.items.filter((d) => d.kind === "swim");
  const cold = swims.map((d) => d.degrees).filter((n): n is number => n !== null);
  const km = dips.items.reduce((n, d) => n + (d.km ?? 0), 0);
  const where = (d: Dip) => beaches.items.find((b) => b.id === d.beachId)?.name || d.title;

  const row = (b: Beach) => (
    <li key={b.id}>
      <span className={r.when}>{b.location || " "}</span>
      <div>
        <h3>
          {b.name} {b.favourite && <StarIcon size={17} filled />}
        </h3>
        {beenTo(b) && <ScorePair a={b.scoreAbby} b={b.scoreKerrie} />}
        {b.notes && <p>{b.notes}</p>}
        {b.photos.length > 0 && (
          <div className={r.prints}>
            {b.photos.map((p) => (
              <PhotoView key={p.id} photo={p} className={r.print} />
            ))}
          </div>
        )}
      </div>
      <span className={s.acts}>
        <button type="button" className={k.btn} onClick={() => dips.edit({ beachId: b.id, kind: "visit" })}>
          we went
        </button>
        <button type="button" className={r.quiet} aria-label={`Edit ${b.name}`} onClick={() => beaches.edit(b)}>
          edit
        </button>
      </span>
    </li>
  );

  return (
    <Room
      title="the surf shack" place="surf"
      meta={lex.beachName}
      scene={
        <svg viewBox="0 0 1100 420" preserveAspectRatio="xMidYMax slice" role="group" aria-label={`The surf shack at ${lex.beachName}, with the tide coming in`}>
          <rect width={1100} height={420} fill="#bcd3d6" />
          <circle cx={900} cy={62} r={30} fill="#f3db8c" {...line} />
          <path d="M120 74q24-22 50-8 22-16 42 4 24 0 22 18H110q-8-12 10-14zM560 52q20-18 42-6 20-12 36 4 18 0 16 14H552q-6-10 8-12z" fill="#fbf6ec" />
          {/* across the lough */}
          <path d="M560 150c60-30 120-34 190-18s120-18 190-10 110 12 170 20v30H560z" fill="#8aa08f" {...line} strokeWidth={2} />
          <rect y={166} width={1100} height={130} fill="#6f97a8" />
          <path d="M0 166h1100" stroke="#3b2b22" strokeWidth={2} />
          <g className={s.boat} {...line}>
            <path d="M700 196h66l-10 16h-46zM732 196v-48l28 40zM728 196v-40l-22 34z" fill="#fbf6ec" strokeWidth={2} />
          </g>
          <Spot label="Jump in: log a swim" onPress={() => (setSplash((n) => n + 1), dips.edit({ kind: "swim" }))} className={s.sea}>
            {range(3).map((i) => (
              <path key={i} className={s.wave} style={{ animationDelay: `${i * -1.7}s`, animationDuration: `${6 + i * 1.5}s` }} d={`M-120 ${208 + i * 30}${range(13).map(() => "q28 -15 55 0t55 0").join("")}v60H-120z`} fill={["#7ea6b5", "#8fb6c1", "#a9cad0"][i]} stroke="#fbf6ec" strokeWidth={4} />
            ))}
          </Spot>
          {splash > 0 && (
            <g key={splash} className={s.splash} stroke="#fbf6ec" strokeWidth={6} strokeLinecap="round">
              <path d="M640 250l-20-34M660 244v-44M682 250l20-34M620 262l-32-14M700 262l32-14" />
            </g>
          )}
          {/* sand */}
          <path d="M0 300c180-26 330 8 520-8s380-26 580 4v124H0z" fill="#e8d5ae" {...line} />
          <path className={s.foam} d="M0 300c180-26 330 8 520-8s380-26 580 4" stroke="#fbf6ec" strokeWidth={9} fill="none" />
          {range(22).map((i) => (
            <path key={i} d={`M${(i * 157) % 1090} ${326 + ((i * 37) % 80)}h${4 + (i % 3) * 5}`} stroke="rgba(59,43,34,.28)" strokeWidth={2.4} strokeLinecap="round" />
          ))}
          {/* the shack */}
          <g {...line}>
            <path d="M86 372V196h250v176z" fill="#7fa3a0" />
            {range(10).map((i) => (
              <path key={i} d={`M${110 + i * 24} 198v172`} stroke="rgba(59,43,34,.28)" strokeWidth={2} />
            ))}
            <path d="M60 200l36-58h234l34 58z" fill="#c4553f" />
            {range(8).map((i) => (
              <path key={i} d={`M${104 + i * 30} 144l-8 54`} stroke="rgba(59,43,34,.35)" strokeWidth={2} />
            ))}
            <path d="M120 226h130v76H120z" fill="#3a2f2b" />
            <path d="M108 302h154v12H108z" fill="#b98a5e" />
            <path d="M112 226h146l14-24H98z" fill="#f6eddc" />
            {range(5).map((i) => (
              <path key={i} d={`M${120 + i * 30} 203l-7 22h15l7-22z`} fill="#c4553f" strokeWidth={1.6} />
            ))}
            {/* what's on the shelves */}
            <path d="M126 262h118" stroke="#b98a5e" strokeWidth={4} />
            <path d="M132 260v-18h14v18zM154 260v-24h10v24zM172 260c-4-14 18-14 14 0zM200 260v-16h34v16z" fill="#f3db8c" strokeWidth={1.8} />
            <path d="M134 300v-20h16v20zM160 300v-26h22v26zM196 300c0-18 34-18 34 0z" fill="#e8a98f" strokeWidth={1.8} />
            <path d="M276 372v-112h44v112z" fill="#33465b" />
            <circle cx={312} cy={318} r={3} fill="#d8a748" />
            <path d="M150 150h128v34H150z" fill="#f6eddc" />
            <text x={214} y={175} textAnchor="middle" stroke="none" fill="#3b2b22" style={{ fontFamily: "var(--k-font-hand), cursive", fontSize: Math.min(28, 250 / (lex.places.surf?.name ?? "surf shack").length), fontWeight: 700 }}>
              {lex.places.surf?.name ?? "surf shack"}
            </text>
          </g>
          <Spot label="Take a board: log a trip to a beach" onPress={() => dips.edit({ kind: "visit" })}>
            <path d="M366 372c-16-60-12-130 8-170 20 40 24 110 8 170z" fill="#f3db8c" {...line} />
            <path d="M374 210v158" stroke="#a9553f" strokeWidth={4} />
            <path d="M406 374c-12-50-8-104 8-138 18 34 20 88 8 138z" fill="#e8a98f" {...line} />
            <path d="M398 300q16-8 32 0" stroke="#fbf6ec" strokeWidth={6} fill="none" />
          </Spot>
          <Spot label="Lace up: log a walk" onPress={() => dips.edit({ kind: "walk" })}>
            <g transform="translate(470 384)" {...line}>
              <path d="M-26 0v-34h18v20l20 4q6 4 4 10z" fill="#7d5034" />
              <path d="M6 4v-34h18v20l20 4q6 4 4 10z" fill="#7d5034" />
              <path d="M-26 0h42M6 4h42" strokeWidth={5} />
              <path d="M-22 -24h10M10 -20h10" stroke="#f3db8c" strokeWidth={2} />
            </g>
          </Spot>
          <Someone look={looks.abby} x={790} y={392} scale={1.12} />
          <Someone look={looks.kerrie} x={852} y={394} scale={1.12} />
          <Dog pose="play" x={948} y={402} scale={1} />
          <g {...line}>
            <path d="M1030 372V262" strokeWidth={5} />
            <path d="M1030 264l46 16-46 18z" fill="#c4553f" />
          </g>
        </svg>
      }
    >
      <p className={s.sum}>
        {dips.items.length ? (
          <>
            {swims.length} {swims.length === 1 ? "swim" : "swims"}
            {cold.length > 0 && `, the coldest at ${Math.min(...cold)}°`}
            {km > 0 && `. ${Math.round(km * 10) / 10} km walked`}. {been.length} {been.length === 1 ? "beach" : "beaches"} so far.
          </>
        ) : (
          "The log's empty. The sea's right there."
        )}
      </p>

      <Section
        title="The log"
        action={
          <button type="button" className={`${k.btn} ${k.btnPrimary}`} onClick={() => dips.edit()}>
            write it down
          </button>
        }
      >
        {log.length ? (
          <ul className={r.log}>
            {log.map((d) => (
              <li key={d.id}>
                <span className={r.when}>{formatDay(d.date) || "sometime"}</span>
                <div>
                  <h3>
                    {where(d)}, {KIND[d.kind]}
                  </h3>
                  {(d.km || d.degrees !== null || d.establishmentId) && (
                    <p>{[d.km && `${d.km} km`, d.degrees !== null && `${d.degrees}° water`, d.establishmentId && `then ${cafes.nameOf(d.establishmentId, "coffee")}`].filter(Boolean).join(", ")}</p>
                  )}
                  {d.notes && <p>{d.notes}</p>}
                  {d.photos.length > 0 && (
                    <div className={r.prints}>
                      {d.photos.map((p) => (
                        <PhotoView key={p.id} photo={p} className={r.print} />
                      ))}
                    </div>
                  )}
                </div>
                <button type="button" className={r.quiet} aria-label={`Edit ${where(d)}`} onClick={() => dips.edit(d)}>
                  edit
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <Nothing>No swims, walks or wanders written down yet.</Nothing>
        )}
      </Section>

      <Section
        title="Beaches we've been to"
        action={
          <button type="button" className={k.btn} onClick={() => beaches.edit({ status: "been" })}>
            add a beach
          </button>
        }
      >
        {been.length ? <ul className={r.log}>{been.map(row)}</ul> : <Nothing>None marked yet.</Nothing>}
      </Section>
      <Section title="Beaches to get to">{want.length ? <ul className={r.log}>{want.map(row)}</ul> : <Nothing>Nothing on the list.</Nothing>}</Section>

      <Section title="The beach passport">
        <Passport title="Sand in everything" stamps={been.map((b) => ({ id: b.id, title: b.name, sub: b.location, date: firstAt(b) }))} none="No stamps yet. Every beach you've been to gets one." />
      </Section>
      {beaches.ui}
      {dips.ui}
    </Room>
  );
}

"use client";

import Link from "next/link";
import { useState } from "react";
import k from "../../kerrie.module.css";
import s from "./realville.module.css";
import { INK } from "./parts";
import { CloseIcon } from "../icons";
import { ZONES, type DestId, type DestInfo, type ZoneId } from "../../_lib/town/plan";
import type { Archetype, Landmark } from "../../_lib/types";
import { plural } from "../../_lib/util";

/* Tiny drawings, one per place, all on a 32 × 32 square. */
const ART: Record<DestId | Archetype, { d: string; fill: string }> = {
  notices: { fill: "#c9a06e", d: "M4 7h24v18H4zM8 11h6v6H8zM17 10h7v5h-7zM15 18h7v5h-7z" },
  coffee: { fill: "#fbf6ec", d: "M7 12h15v7a7 7 0 0 1-15 0zM22 14h2a3 3 0 0 1 0 6h-2M11 8c-2-3 2-3 0-5M17 8c-2-3 2-3 0-5M5 28h19" },
  outings: { fill: "#f3db8c", d: "M8 12h16v14H8zM12 12V8h8v4M8 18h16M13 18v3M19 18v3" },
  bakeries: { fill: "#d6a24a", d: "M5 20c0-8 22-8 22 0 0 3-22 3-22 0zM11 15l3 4M16 14l3 4M21 15l2 3" },
  cookies: { fill: "#d6a24a", d: "M16 5a11 11 0 1 0 .1 0zM12 12h.1M19 11h.1M21 18h.1M13 20h.1" },
  wishlist: { fill: "#c23a2b", d: "M10 28V11a6 6 0 0 1 12 0v17zM8 28h16M12 14h8" },
  gazette: { fill: "#fbf6ec", d: "M6 7h20v18H6zM9 11h14M9 15h6M9 19h6M18 15h5v6h-5z" },
  dictionary: { fill: "#bed4de", d: "M16 9q-6-4-11-1v16q5-3 11 1 6-4 11-1V8q-5-3-11 1zM16 9v16" },
  library: { fill: "#b8694d", d: "M5 27V13l11-7 11 7v14zM9 27v-9h3v9M14 27V16h4v11M20 27v-9h3v9" },
  far: { fill: "#fbf6ec", d: "M4 25q12-14 24 0M4 17q12-14 24 0M9 12.6v8M16 10.2v8M23 12.6v8M5 27h22" },
  archives: { fill: "#e6dcc6", d: "M4 12l12-7 12 7zM7 12v13M13 12v13M19 12v13M25 12v13M4 27h24" },
  map: { fill: "#cadbb0", d: "M4 9l8-3 8 3 8-3v18l-8 3-8-3-8 3zM12 6v18M20 9v18" },
  radio: { fill: "#c46c45", d: "M5 13h22v13H5zM9 13l11-8M11 19a3.500 3.500 0 1 0 .1 0M19 18h5M19 22h5" },
  cinema: { fill: "#8a3b2b", d: "M5 13h22v13H5zM5 13l-1-5 22-4 1 5zM10 7l3 5M17 6l3 5" },
  crumbs: { fill: "#b8694d", d: "M3 27V16l8 4v-4l8 4v-4l8 4v7zM22 16V5h5v12" },
  arcade: { fill: "#6b4a7a", d: "M6 22h20v5H6zM16 22v-9M16 13a4 4 0 1 0-.1 0" },
  travel: { fill: "#9fbfc4", d: "M16 4a11 11 0 1 0 .1 0zM5 15h22M16 4c-8 7-8 15 0 22M16 4c8 7 8 15 0 22" },
  post: { fill: "#fbf6ec", d: "M4 9h24v15H4zM4 9l12 9 12-9" },
  hall: { fill: "#7fa595", d: "M8 15a8 8 0 0 1 16 0zM16 7V3M5 15h22v11H5zM10 19v7M16 19v7M22 19v7" },
  park: { fill: "#8fa071", d: "M16 4a7 7 0 0 1 5 12 6 6 0 0 1-10 0A7 7 0 0 1 16 4zM16 14v13M8 27h16" },
  surf: { fill: "#e9c46a", d: "M13 28C7 18 10 7 18 3c5 9 3 19-5 25zM13 28L18 3" },
  beach: { fill: "#c4553f", d: "M4 15C7 5 25 5 28 15zM16 15v12M6 28h20" },
  house: { fill: "#b25f45", d: "M6 14L16 5l10 9v13H6zM13 27v-8h6v8M22 10V5" },
  cafe: { fill: "#fbf6ec", d: "M7 12h15v7a7 7 0 0 1-15 0zM22 14h2a3 3 0 0 1 0 6h-2M5 28h19" },
  bakery: { fill: "#d6a24a", d: "M5 20c0-8 22-8 22 0 0 3-22 3-22 0zM11 15l3 4M16 14l3 4M21 15l2 3" },
  pub: { fill: "#e9c46a", d: "M8 9h13v18H8zM21 13h4v9h-4M12 13v10M17 13v10M7 9q3-5 7-2 4-4 8 2" },
  snug: { fill: "#e9c46a", d: "M10 5h12l-2 22h-8zM11 11h10" },
  university: { fill: "#a4513b", d: "M4 27V14h8V5h8v9h8v13zM14 27v-7h4v7M16 5V2" },
  tower: { fill: "#8fb0ba", d: "M10 28V5h12v23zM13 9h6M13 13h6M13 17h6M13 21h6" },
  office: { fill: "#f1e6cf", d: "M4 27V12h24v15zM8 16h5v4H8zM19 16h5v4h-5zM14 27v-6h4v6M4 12q12-6 24 0" },
  cottage: { fill: "#f1ead8", d: "M4 16l5-8h14l5 8v11H4zM14 27v-7h5v7M4 16h24" },
  seaside: { fill: "#9fbfc4", d: "M4 22q4-4 8 0t8 0 8 0M4 27q4-4 8 0t8 0 8 0M16 18V5l8 11z" },
  detached: { fill: "#efe3c9", d: "M6 14L16 6l10 8v13H6zM14 27v-7h5v7M9 17h3v3H9z" },
};

export function PlaceGlyph({ id, size = 34 }: { id: DestId | Archetype; size?: number }) {
  const a = ART[id];
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true" className={s.glyph}>
      <path d={a.d} fill={a.fill} stroke={INK} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export interface DirectoryPlace {
  key: string;
  zone: ZoneId;
  art: DestId | Archetype;
  title: string;
  blurb: string;
  href: string; // "" if there's nowhere to go in
  landmark?: Landmark;
}

/** The town directory: every place, by district, with a way in and a way there. */
export function Directory({ town, places, here, onWalk, onLook, onBuild, onTour, onClose }: { town: string; places: DirectoryPlace[]; here: ZoneId; onWalk: (key: string) => void; onLook: (l: Landmark) => void; onBuild: () => void; onTour: () => void; onClose: () => void }) {
  const [zone, setZone] = useState<ZoneId | "all">("all");
  const shown = ZONES.filter((z) => zone === "all" || z.id === zone);
  return (
    <nav id="rv-directory" className={s.directory} aria-label="Town directory">
      <div className={s.dirHead}>
        <h2 className={s.dirTitle}>{town} directory</h2>
        <button type="button" className={`${k.iconBtn} ${k.btnGhost}`} onClick={onClose} aria-label="Close the directory">
          <CloseIcon />
        </button>
      </div>
      {/* the street as a line, like a tube map with one line */}
      <div className={s.dirLine} role="group" aria-label="Show one part of town">
        {ZONES.map((z) => (
          <button key={z.id} type="button" aria-pressed={zone === z.id} data-here={here === z.id || undefined} onClick={() => setZone((v) => (v === z.id ? "all" : z.id))}>
            <span>{z.label}</span>
            {here === z.id && <small>you are here</small>}
          </button>
        ))}
      </div>
      {shown.map((z) => (
        <section key={z.id}>
          <h3 className={s.dirSub}>{z.label}</h3>
          <ul className={s.dirList}>
            {places
              .filter((p) => p.zone === z.id)
              .map((p) => (
                <li key={p.key} data-place={p.key}>
                  <PlaceGlyph id={p.art} />
                  {p.href ? (
                    <Link href={p.href} className={s.dirName}>
                      <span>{p.title}</span>
                      <small>{p.blurb}</small>
                    </Link>
                  ) : (
                    <button type="button" className={s.dirName} onClick={() => (p.landmark ? onLook(p.landmark) : onWalk(p.key))}>
                      <span>{p.title}</span>
                      <small>{p.blurb}</small>
                    </button>
                  )}
                  <button type="button" className={s.dirWalk} onClick={() => onWalk(p.key)} aria-label={`Walk to ${p.title}`}>
                    walk
                  </button>
                </li>
              ))}
          </ul>
        </section>
      ))}
      <div className={s.dirActions}>
        <button type="button" className={`${k.btn} ${k.btnPrimary}`} onClick={onBuild}>
          Add a building
        </button>
        <button type="button" className={k.btn} onClick={onTour}>
          Show me round
        </button>
      </div>
      <p className={s.dirFoot}>{plural(places.length, "place")} in town. Tap a name to go in, or walk there.</p>
    </nav>
  );
}

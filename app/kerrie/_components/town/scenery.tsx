import type { ReactNode } from "react";
import s from "./realville.module.css";
import { seeded, formatDay } from "../../_lib/util";
import type { MeaningfulDate } from "../../_lib/types";
import type { ZoneId } from "../../_lib/town/plan";
import { BASE, DISPLAY, FRONT, H, HAND, INK, KERB, ROAD_BOTTOM, ROAD_TOP, TreeShadow, type TreeSpec } from "./parts";
import type { Drawn } from "./buildings";

/* The bits of the picture that aren't buildings: hills, ground, signs, patterns. */

export type Zones = { id: ZoneId; from: number; to: number }[];
export const zoneOf = (zones: Zones, id: ZoneId) => zones.find((z) => z.id === id)!;

/* ───────────────────────── seasons ───────────────────────── */

export type Season = "spring" | "summer" | "autumn" | "winter";
export const seasonOf = (month: number): Season => (month < 2 || month === 11 ? "winter" : month < 5 ? "spring" : month < 8 ? "summer" : "autumn");

const LEAVES: Record<Season, { colour: string; dark: string }[]> = {
  spring: [{ colour: "#a9bd7c", dark: "#6f8a4f" }, { colour: "#e6b9bd", dark: "#b97f86" }, { colour: "#8fa071", dark: "#5d7859" }, { colour: "#c5cf93", dark: "#8d9a5c" }],
  summer: [{ colour: "#8fa071", dark: "#5d7859" }, { colour: "#a8b07f", dark: "#6f7d55" }, { colour: "#7f9a62", dark: "#56704a" }, { colour: "#b3b76e", dark: "#7d8146" }],
  autumn: [{ colour: "#d6a24a", dark: "#a1762a" }, { colour: "#c46c45", dark: "#8f4429" }, { colour: "#8fa071", dark: "#5d7859" }, { colour: "#b98a3d", dark: "#86602a" }],
  winter: [{ colour: "#74897a", dark: "#4b6156" }, { colour: "#b59a78", dark: "#84694c" }, { colour: "#8b9c86", dark: "#5f7261" }, { colour: "#a58a72", dark: "#735b47" }],
};
export const dressTree = (t: TreeSpec, season: Season): TreeSpec => ({ ...t, ...LEAVES[season][Math.abs(Math.round(t.x / 37)) % 4] });

/* ───────────────────────── background ───────────────────────── */

function ridgePath(width: number, townEnd: number, sea: number) {
  const rand = seeded(7);
  const pts: [number, number][] = [];
  for (let x = -40; x <= width + 120; x += 110) {
    let y = 372 + Math.sin(x / 520) * 34 + (rand() - 0.5) * 18;
    // a big hill with a craggy nose, a little way into town
    const d = (x - townEnd * 0.32) / 260;
    if (Math.abs(d) < 1.6) y -= 120 * Math.exp(-d * d * 1.4);
    // and it all comes down to the sea
    y = Math.min(BASE, y + Math.max(0, x - (sea - 900)) * 0.34);
    pts.push([x, y]);
  }
  let d = `M${pts[0][0]} ${BASE}L${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1];
    const [x1, y1] = pts[i];
    d += `Q${x0 + 55} ${y0} ${(x0 + x1) / 2} ${(y0 + y1) / 2}`;
  }
  return `${d}L${pts[pts.length - 1][0]} ${BASE}Z`;
}

/** Flat grey rooftops, two church spires and a dome. */
function skyline(from: number, to: number) {
  const rand = seeded(21);
  let d = `M${from} ${BASE}`;
  let x = from;
  while (x < to) {
    const w = 34 + rand() * 62;
    const h = 130 + rand() * 120;
    const kind = Math.floor(rand() * 6);
    const top = BASE - h;
    if (kind === 0) d += `L${x} ${top + 40}L${x + w / 2} ${top - 60}L${x + w} ${top + 40}`;
    else if (kind === 1) d += `V${top}q${w / 2} -44 ${w} 0`;
    else if (kind === 2) d += `V${top}h${w * 0.4}v-26h${w * 0.2}v26h${w * 0.4}`;
    else d += `V${top}H${x + w}`;
    x += w;
  }
  return `${d}V${BASE}Z`;
}

export function Background({ width, zones }: { width: number; zones: Zones }) {
  const main = zoneOf(zones, "main");
  const city = zoneOf(zones, "city");
  const townEnd = zoneOf(zones, "park").from + 200;
  const coast = zoneOf(zones, "coast");
  const hillAt = main.to;
  const noseX = hillAt * 0.32;
  const craneX = hillAt * 0.62;
  return (
    <g className={s.far}>
      <path d={ridgePath(width, hillAt, coast.from)} className={s.hill} strokeWidth={2} strokeLinejoin="round" />
      <path d={`M${noseX + 40} 262l26 10 8 18-10 6 6 14`} className={s.hillLine} strokeWidth={2} fill="none" strokeLinecap="round" />
      {/* two big yellow cranes, far off */}
      {[craneX, craneX + 170].map((cx) => (
        <g key={cx} className={s.crane}>
          <path d={`M${cx} ${BASE}L${cx + 12} 214H${cx + 118}L${cx + 130} ${BASE}H${cx + 116}L${cx + 108} 232H${cx + 22}L${cx + 14} ${BASE}Z`} />
          <rect x={cx - 6} y={198} width={142} height={18} />
          <rect x={cx + 50} y={214} width={22} height={14} />
        </g>
      ))}
      {/* the city behind the city */}
      <path d={skyline(city.from - 160, city.to + 60)} className={s.skyline} strokeWidth={2} strokeLinejoin="round" />
      {/* out afield: mountains, fields and a lough */}
      <path
        d={`M${townEnd - 60} ${BASE}L${townEnd + 120} 420L${townEnd + 220} 470L${townEnd + 380} 360L${townEnd + 520} 450L${townEnd + 700} 380L${townEnd + 900} 470L${townEnd + 1100} 400L${Math.max(townEnd + 1200, coast.from - 260)} 480L${coast.from + 40} ${BASE}Z`}
        className={s.mountain}
        strokeWidth={2}
        strokeLinejoin="round"
      />
      <path
        d={`M${townEnd - 120} ${BASE}C${townEnd + 80} 480 ${townEnd + 300} 520 ${townEnd + 520} 500S${townEnd + 900} 470 ${townEnd + 1200} 510S${coast.from - 200} 530 ${coast.from + 160} ${BASE}Z`}
        className={s.fields}
        stroke={INK}
        strokeWidth={2.4}
      />
      <path
        d={`M${townEnd + 40} 540C${townEnd + 300} 520 ${townEnd + 500} 560 ${townEnd + 760} 530M${townEnd + 200} 512l40 80M${townEnd + 620} 520l-30 76M${townEnd + 980} 506l30 90M${townEnd + 1300} 520l-20 70`}
        stroke="rgba(59,43,34,.35)"
        strokeWidth={2}
        fill="none"
        strokeDasharray="1 7"
        strokeLinecap="round"
      />
      <rect x={townEnd + 60} y={590} width={coast.from - townEnd - 100} height={BASE - 590} className={s.lough} stroke={INK} strokeWidth={2} />
      {/* the sea, once you get there */}
      <path d={`M${coast.from - 120} 552q60 8 120 0H${width + 20}V${BASE}H${coast.from - 120}z`} className={s.sea} stroke={INK} strokeWidth={2.2} />
      <path d={`M${coast.from + 520} 552q60-34 150-30t150 30z`} fill="#8f9aa0" stroke={INK} strokeWidth={2} />
    </g>
  );
}

/** The sea's own movement, drawn over the far background. */
export function Surf({ from, to }: { from: number; to: number }) {
  const rows = [566, 584, 604, 624];
  return (
    <g>
      {rows.map((y, r) => (
        <path
          key={y}
          className={s.waves}
          style={{ animationDuration: `${4 + r * 0.8}s`, animationDelay: `${-r}s` }}
          d={Array.from({ length: Math.ceil((to - from) / 130) }, (_, i) => `M${from + i * 130 + (r % 2) * 60} ${y}q${8 + r * 2}-${5 + r} ${16 + r * 4} 0t${16 + r * 4} 0`).join("")}
          stroke="#fbf6ec"
          strokeWidth={1.8 + r * 0.4}
          fill="none"
          strokeLinecap="round"
        />
      ))}
    </g>
  );
}

export function Ground({ width, zones }: { width: number; zones: Zones }) {
  const grassFrom = zoneOf(zones, "park").from;
  const coast = zoneOf(zones, "coast").from;
  const far = [
    { x: -10, to: grassFrom, fill: "#c9b89b", pat: "rv-pavers" },
    { x: grassFrom, to: coast, fill: "#d8c79f", pat: "rv-gravel" },
    { x: coast, to: width + 10, fill: "#c79a6b", pat: "rv-boards" },
  ];
  const near = [
    { x: -10, to: grassFrom, fill: "#c9b89b", pat: "rv-pavers" },
    { x: grassFrom, to: coast, fill: "#a8b07f", pat: "rv-grass" },
    { x: coast, to: width + 10, fill: "#ead9ae", pat: "rv-sand" },
  ];
  return (
    <g>
      {far.map((g) => (
        <g key={g.x}>
          <rect x={g.x} y={BASE} width={g.to - g.x} height={KERB - BASE} fill={g.fill} stroke={INK} strokeWidth={2.6} />
          <rect x={g.x} y={BASE} width={g.to - g.x} height={KERB - BASE} fill={`url(#${g.pat})`} />
        </g>
      ))}
      <rect x={-10} y={KERB} width={width + 20} height={8} fill="#b7ad9b" stroke={INK} strokeWidth={2} />
      <rect x={-10} y={ROAD_TOP} width={width + 20} height={ROAD_BOTTOM - ROAD_TOP} className={s.road} />
      <rect x={-10} y={ROAD_TOP} width={width + 20} height={ROAD_BOTTOM - ROAD_TOP} fill="url(#rv-tarmac)" />
      <path d={`M0 ${(ROAD_TOP + ROAD_BOTTOM) / 2}H${width}`} stroke="#efe3c9" strokeWidth={4} strokeDasharray="34 30" />
      <rect x={-10} y={ROAD_BOTTOM} width={width + 20} height={8} fill="#b7ad9b" stroke={INK} strokeWidth={2} />
      {near.map((g) => (
        <g key={g.x}>
          <rect x={g.x} y={ROAD_BOTTOM + 8} width={g.to - g.x} height={H - ROAD_BOTTOM + 100} fill={g.fill} stroke={INK} strokeWidth={2.6} />
          <rect x={g.x} y={ROAD_BOTTOM + 8} width={g.to - g.x} height={H - ROAD_BOTTOM + 100} fill={`url(#${g.pat})`} />
        </g>
      ))}
    </g>
  );
}

/** Little flags between two lamp posts, for when there's something to celebrate. */
export function Bunting({ from, to }: { from: number; to: number }) {
  const y = FRONT - 196;
  const cols = ["#c4553f", "#e9c46a", "#7fa3a0", "#d9799e", "#fbf6ec"];
  const n = Math.max(6, Math.round((to - from) / 34));
  const sag = (t: number) => y + 40 * (1 - (2 * t - 1) ** 2);
  return (
    <g>
      <path d={`M${from} ${y}Q${(from + to) / 2} ${y + 80} ${to} ${y}`} stroke={INK} strokeWidth={2} fill="none" />
      {Array.from({ length: n - 1 }, (_, i) => {
        const t = (i + 1) / n;
        const x = from + (to - from) * t;
        return <path key={i} d={`M${x - 10} ${sag(t) - 1}h20l-10 20z`} fill={cols[i % 5]} stroke={INK} strokeWidth={1.6} strokeLinejoin="round" />;
      })}
    </g>
  );
}

export function Wreath({ x }: { x: number }) {
  const y = FRONT - 138;
  return (
    <g>
      <circle cx={x} cy={y} r={14} fill="none" stroke={INK} strokeWidth={11} />
      <circle cx={x} cy={y} r={14} fill="none" stroke="#4d7056" strokeWidth={7} strokeDasharray="5 1.5" />
      {[0, 1, 2, 3, 4].map((i) => (
        <circle key={i} cx={x + Math.cos(i * 1.26) * 14} cy={y + Math.sin(i * 1.26) * 14} r={2.6} fill="#c4553f" stroke={INK} strokeWidth={0.9} />
      ))}
      <path d={`M${x} ${y + 15}l-10 11 2-12M${x} ${y + 15}l10 11-2-12`} fill="#c4553f" stroke={INK} strokeWidth={1.6} strokeLinejoin="round" />
    </g>
  );
}

/* ───────────────────────── the entrance ───────────────────────── */

export function entrance(x: number, town: string, tagline: string, population: string): Drawn & { front: ReactNode } {
  const cx = x + 330;
  const bw = 400;
  const tag = Math.min(30, 300 / Math.max(1, tagline.length * 0.46));
  return {
    lights: [],
    trees: [
      { x: x + 60, base: KERB - 4, r: 84, colour: "#8fa071", dark: "#5d7859", delay: -1 },
      { x: x + 560, base: KERB - 4, r: 70, colour: "#d6a24a", dark: "#a1762a", delay: -3 },
    ],
    tag: { x: cx, y: 0 },
    node: (
      <g>
        <path d={`M${x - 10} ${BASE}c10-40 40-50 60-34 14-26 50-28 64 0 18-18 50-14 56 8 20-14 50-8 56 14 18-10 44-4 50 14 16-12 40-6 46 10 14-8 38-4 44 8 18-10 40-2 46 12 14-6 30 0 34 6V${BASE}Z`} fill="#6f8a57" stroke={INK} strokeWidth={2.4} strokeLinejoin="round" />
      </g>
    ),
    front: (
      <g>
        <rect x={cx - bw / 2 + 26} y={430} width={16} height={FRONT - 430} fill="#7d5034" stroke={INK} strokeWidth={3} />
        <rect x={cx + bw / 2 - 42} y={430} width={16} height={FRONT - 430} fill="#7d5034" stroke={INK} strokeWidth={3} />
        <ellipse cx={cx} cy={FRONT + 2} rx={bw / 2 + 30} ry={10} fill="rgba(59,43,34,.16)" />
        <path d={`M${cx - bw / 2 - 20} ${FRONT}c6-30 30-36 46-22 10-20 38-22 48 0 12-14 34-12 40 6 16-10 34-2 36 16z`} fill="#7f9a62" stroke={INK} strokeWidth={2.2} />
        <path d={`M${cx + bw / 2 - 150} ${FRONT}c6-30 30-36 46-22 10-20 38-22 48 0 12-14 34-12 40 6 16-10 34-2 36 16z`} fill="#7f9a62" stroke={INK} strokeWidth={2.2} />
        {[-180, -160, -140, -120, 64, 86, 108, 130, 150].map((dx, i) => (
          <circle key={i} cx={cx + dx} cy={FRONT - 22 - (i % 3) * 6} r={5} fill={["#d48a78", "#f3db8c", "#fbf6ec", "#c46c45"][i % 4]} stroke={INK} strokeWidth={1.3} />
        ))}
        <g className={s.entranceSign}>
          <path d={`M${cx - bw / 2} 620V470q0-60 ${bw / 2} -76q${bw / 2} 16 ${bw / 2} 76V620Z`} fill="#2f5a4e" stroke={INK} strokeWidth={3.5} strokeLinejoin="round" />
          <path d={`M${cx - bw / 2 + 14} 606V474q0-48 ${bw / 2 - 14} -64q${bw / 2 - 14} 16 ${bw / 2 - 14} 64V606Z`} fill="none" stroke="#e9c46a" strokeWidth={2.4} />
          <text x={cx} y={470} textAnchor="middle" style={HAND} fontSize={30} fill="#fbf6ec">
            welcome to
          </text>
          <text x={cx} y={552} textAnchor="middle" style={DISPLAY} fontSize={Math.min(82, 640 / Math.max(1, town.length))} fontStyle="italic" fontWeight={600} fill="#f3e6c8">
            {town}
          </text>
          <path d={`M${cx - 120} 578q60-12 120 0t120 0`} stroke="#e9c46a" strokeWidth={2.4} fill="none" strokeLinecap="round" />
          {population.trim() ? (
            <text x={cx} y={604} textAnchor="middle" style={HAND} fontSize={24} fill="#e9c46a">
              {`pop. ${population.trim()}`}
            </text>
          ) : (
            <path d={`M${cx - 18} 594l8 6 10-6 10 6 8-6`} stroke="#e9c46a" strokeWidth={2} fill="none" strokeLinecap="round" />
          )}
          <path d={`M${cx - 120} 620v22M${cx + 120} 620v22`} stroke={INK} strokeWidth={2} strokeDasharray="3 3" />
          <g className={s.plankSwing} style={{ transformOrigin: `${cx}px 620px` }}>
            <rect x={cx - 150} y={640} width={300} height={46} rx={3} fill="url(#rv-wood)" stroke={INK} strokeWidth={3} />
            <text x={cx} y={672} textAnchor="middle" style={HAND} fontSize={tag} fontWeight={700} fill="#fbf6ec">
              {tagline}
            </text>
          </g>
        </g>
      </g>
    ),
  };
}

export function goodbye(x: number, town: string): Drawn & { front: ReactNode } {
  const cx = x + 220;
  return {
    lights: [],
    trees: [{ x: x + 420, base: KERB - 4, r: 80, colour: "#8fa071", dark: "#5d7859", delay: -2 }],
    tag: { x: cx, y: 0 },
    node: <g />,
    front: (
      <g>
        <rect x={cx - 4} y={720} width={8} height={FRONT - 720} fill="#7d5034" stroke={INK} strokeWidth={2} />
        <rect x={cx - 90} y={690} width={180} height={64} rx={4} fill="#fbf6ec" stroke={INK} strokeWidth={2.6} />
        <text x={cx} y={716} textAnchor="middle" style={HAND} fontSize={20} fill={INK}>
          you are now leaving {town}
        </text>
        <text x={cx} y={740} textAnchor="middle" style={HAND} fontSize={20} fill="#c4553f">
          come back soon
        </text>
      </g>
    ),
  };
}

/* ───────────────────────── small things in the street ───────────────────────── */

export type DateMark = { date: MeaningfulDate; spot: "pavement" | "lamp"; x: number };

/** Pavement dates go every so often along the near kerb; lamp dates take every other lamp. */
export function placeDateMarks(dates: MeaningfulDate[], lamps: number[], townEnd: number): DateMark[] {
  const wanted = dates
    .filter((d) => d.townSpot === "pavement" || d.townSpot === "lamp")
    .sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
  const out: DateMark[] = [];
  let slab = 0;
  let post = 0;
  for (const d of wanted) {
    if (d.townSpot === "lamp") {
      const x = lamps[1 + post * 2];
      if (x === undefined) continue;
      post++;
      out.push({ date: d, spot: "lamp", x });
    } else {
      let x = 1060 + slab * 1460;
      if (lamps.some((l) => Math.abs(l - x) < 90)) x += 180;
      if (x > townEnd - 160) continue;
      slab++;
      out.push({ date: d, spot: "pavement", x });
    }
  }
  return out;
}

/** Letters scratched into one paving slab, the way people do in wet concrete. */
export function PavementMark({ x, date }: { x: number; date: MeaningfulDate }) {
  const y = ROAD_BOTTOM + 12;
  const label = date.townLabel.trim();
  const day = formatDay(date.date, { short: true });
  return (
    <g>
      <rect x={x - 66} y={y - 2} width={132} height={36} fill="transparent" />
      <path d={`M${x - 60} ${y + 2}h120l-2 28h-116z`} fill="#bfae8f" stroke="rgba(59,43,34,.55)" strokeWidth={1.4} strokeLinejoin="round" />
      <text x={x} y={y + 22} textAnchor="middle" style={HAND} fontSize={16} fontWeight={700} fill="rgba(59,43,34,.62)" letterSpacing="0.04em">
        {label ? `${label} · ${day}` : day}
      </text>
    </g>
  );
}

/** A little enamel plaque screwed to a lamp post. */
export function LampPlaque({ x, date }: { x: number; date: MeaningfulDate }) {
  const y = FRONT - 150;
  const label = date.townLabel.trim();
  return (
    <g>
      <rect x={x - 34} y={y - 4} width={68} height={42} fill="transparent" />
      <rect x={x - 30} y={y} width={60} height={label ? 34 : 24} rx={4} fill="#f6ecd8" stroke={INK} strokeWidth={1.8} />
      <circle cx={x - 25} cy={y + 5} r={1.4} fill={INK} />
      <circle cx={x + 25} cy={y + 5} r={1.4} fill={INK} />
      <text x={x} y={y + 16} textAnchor="middle" style={HAND} fontSize={13} fontWeight={700} fill={INK}>
        {formatDay(date.date, { short: true })}
      </text>
      {label && (
        <text x={x} y={y + 29} textAnchor="middle" style={HAND} fontSize={11} fill="#6e5848">
          {label}
        </text>
      )}
    </g>
  );
}

/** A round blue heritage plaque, for a building where something happened. */
export function BluePlaque({ x, y, text }: { x: number; y: number; text: string }) {
  const words = text.split(/\s+/);
  const half = Math.ceil(words.length / 2);
  const lines = words.length > 1 ? [words.slice(0, half).join(" "), words.slice(half).join(" ")] : [text];
  const size = Math.min(10, 38 / Math.max(...lines.map((l) => l.length * 0.55)));
  return (
    <g className={s.plaqueMark}>
      <circle cx={x} cy={y} r={24} fill="#2f5d8a" stroke={INK} strokeWidth={2.2} />
      <circle cx={x} cy={y} r={20.5} fill="none" stroke="#f6ecd8" strokeWidth={1.2} />
      {lines.map((l, i) => (
        <text key={i} x={x} y={y + (lines.length === 1 ? 3.5 : i === 0 ? -2 : 10)} textAnchor="middle" style={DISPLAY} fontSize={size} fontWeight={600} fill="#f6ecd8">
          {l}
        </text>
      ))}
    </g>
  );
}

export function Defs({ width, trees }: { width: number; trees: TreeSpec[] }) {
  const awnings = [
    ["#d8a748", "#f6ecd8"],
    ["#5d7859", "#f6ecd8"],
    ["#c4553f", "#f6ecd8"],
    ["#33465b", "#f6ecd8"],
  ];
  return (
    <defs>
      <filter id="rv-wobble" x="-1%" y="-2%" width="102%" height="104%">
        <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves={2} seed={7} />
        <feDisplacementMap in="SourceGraphic" scale={3} />
      </filter>
      <pattern id="rv-bricks" width={22} height={12} patternUnits="userSpaceOnUse">
        <path d="M0 .5H22M0 6.5H22M5.5 0v6M16.5 6v6" stroke="rgba(60,25,15,.28)" strokeWidth={1} />
      </pattern>
      <pattern id="rv-slates" width={26} height={12} patternUnits="userSpaceOnUse">
        <path d="M0 11.5H26M6 0v12M19 0v12" stroke="rgba(20,20,30,.3)" strokeWidth={1.1} />
      </pattern>
      <pattern id="rv-render" width={40} height={40} patternUnits="userSpaceOnUse">
        <circle cx={6} cy={8} r={0.9} fill="rgba(90,70,50,.22)" />
        <circle cx={26} cy={20} r={1.1} fill="rgba(90,70,50,.18)" />
        <circle cx={14} cy={33} r={0.8} fill="rgba(90,70,50,.2)" />
      </pattern>
      <pattern id="rv-ashlar" width={44} height={20} patternUnits="userSpaceOnUse">
        <path d="M0 .5H44M0 10.5H44M11 0v10M33 10v10" stroke="rgba(90,70,40,.22)" strokeWidth={1} />
      </pattern>
      <pattern id="rv-tiles" width={12} height={12} patternUnits="userSpaceOnUse">
        <path d="M0 .5H12M.5 0V12" stroke="rgba(255,255,255,.12)" strokeWidth={1} />
      </pattern>
      <pattern id="rv-pavers" width={34} height={16} patternUnits="userSpaceOnUse">
        <path d="M0 .5H34M0 8.5H34M8 0v8M25 8v8" stroke="rgba(70,50,30,.28)" strokeWidth={1.2} />
      </pattern>
      <pattern id="rv-tarmac" width={30} height={30} patternUnits="userSpaceOnUse">
        <circle cx={5} cy={7} r={1} fill="rgba(255,255,255,.12)" />
        <circle cx={20} cy={22} r={1.2} fill="rgba(0,0,0,.12)" />
      </pattern>
      <pattern id="rv-grass" width={60} height={40} patternUnits="userSpaceOnUse">
        <path d="M8 30l2-6M30 14l1-5M48 34l2-6" stroke="rgba(70,90,60,.4)" strokeWidth={1.6} strokeLinecap="round" />
      </pattern>
      <pattern id="rv-gravel" width={46} height={34} patternUnits="userSpaceOnUse">
        <path d="M6 8h.1M22 4h.1M36 14h.1M12 22h.1M30 27h.1M42 30h.1" stroke="rgba(90,70,40,.4)" strokeWidth={3} strokeLinecap="round" />
      </pattern>
      <pattern id="rv-boards" width={120} height={12} patternUnits="userSpaceOnUse">
        <path d="M0 .5H120M0 6.5H120M34 0v6M96 6v6" stroke="rgba(60,35,15,.4)" strokeWidth={1.2} />
      </pattern>
      <pattern id="rv-sand" width={70} height={44} patternUnits="userSpaceOnUse">
        <path d="M6 10h.1M28 20h.1M52 8h.1M62 32h.1M16 36h.1" stroke="rgba(140,105,55,.55)" strokeWidth={2.6} strokeLinecap="round" />
        <path d="M30 34q8-5 16 0M2 24q6-4 12 0" stroke="rgba(140,105,55,.35)" strokeWidth={1.5} fill="none" strokeLinecap="round" />
      </pattern>
      <pattern id="rv-cork" width={18} height={18} patternUnits="userSpaceOnUse">
        <circle cx={3} cy={4} r={1} fill="rgba(90,55,25,.35)" />
        <circle cx={12} cy={11} r={1.3} fill="rgba(90,55,25,.3)" />
        <circle cx={7} cy={15} r={0.8} fill="rgba(255,230,190,.4)" />
      </pattern>
      <pattern id="rv-wood" width={200} height={14} patternUnits="userSpaceOnUse">
        <rect width={200} height={14} fill="#8a5a3b" />
        <path d="M0 4c40 2 80-2 120 0s60 2 80 0M0 10c30-2 70 2 110 0s70-2 90 0" stroke="rgba(40,20,10,.3)" strokeWidth={1.2} fill="none" />
      </pattern>
      {awnings.map(([a, b], i) => (
        <pattern key={i} id={`rv-awn-${i}`} width={24} height={60} patternUnits="userSpaceOnUse">
          <rect width={12} height={60} fill={a} />
          <rect x={12} width={12} height={60} fill={b} />
        </pattern>
      ))}
      <radialGradient id="rv-glow">
        <stop offset="0" stopColor="#ffe3a0" stopOpacity={0.8} />
        <stop offset="1" stopColor="#ffe3a0" stopOpacity={0} />
      </radialGradient>
      <mask id="rv-occlude" maskUnits="userSpaceOnUse" x={-10} y={-10} width={width + 20} height={H + 20}>
        <rect x={-10} y={-10} width={width + 20} height={H + 20} fill="#fff" />
        <g fill="#000">
          {trees.map((t, i) => (
            <TreeShadow key={i} {...t} />
          ))}
        </g>
      </mask>
    </defs>
  );
}

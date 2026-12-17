/*
 * The newer end of town: the city, the park and the coast. Same rules as
 * buildings.tsx: plain functions, fixed widths, one line colour.
 */
import s from "./realville.module.css";
import { BASE, DISPLAY, HAND, INK, KERB, STONE, Sash, fit, type Rect } from "./parts";
import { Door, Wall, darken, type Drawn } from "./buildings";

const n = (count: number) => Array.from({ length: count }, (_, i) => i);

/* ───────────────────────── landmarks ───────────────────────── */

/** A tall glass office block with a name at the top and a nonsense ticker. */
export function tower(x: number, o: { name: string; colour: string; seed: number }): Drawn {
  const L = x + 50;
  const w = 190;
  const side = 34;
  const T = 176;
  const floors = 13;
  const gap = (BASE - 110 - T - 54) / floors;
  const pane = (f: number, c: number): Rect => ({ x: L + 10 + c * 35, y: T + 54 + f * gap, w: 30, h: gap - 8 });
  const lights = n(floors).flatMap((f) => n(5).filter((c) => (f * 5 + c * 3 + o.seed) % 4 < 2).map((c) => pane(f, c)));
  const dark = darken(o.colour, 0.72);
  return {
    lights,
    trees: [],
    tag: { x: L + w / 2, y: T + 96 },
    plaque: { x: L + w + 12, y: BASE - 66 },
    door: L + w / 2,
    node: (
      <g>
        <path d={`M${L + 40} ${T}v-34M${L + 34} ${T - 22}h12M${L + 36} ${T - 12}h8`} stroke={INK} strokeWidth={3} strokeLinecap="round" />
        <circle className={s.blinker} cx={L + 40} cy={T - 38} r={4} fill="#c4553f" stroke={INK} strokeWidth={1.4} />
        <path d={`M${L + 96} ${T}v-18h52v18`} fill={STONE} stroke={INK} strokeWidth={2.4} />
        {/* shaded return wall, so it stands up off the page */}
        <path d={`M${L + w} ${T}l${side} 22V${BASE}h-${side}z`} fill={dark} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
        {n(floors).map((f) => (
          <path key={f} d={`M${L + w + 5} ${T + 58 + f * gap}l${side - 10} 6v${gap - 14}l-${side - 10}-4z`} fill="rgba(205,219,220,.5)" stroke={INK} strokeWidth={1.2} />
        ))}
        <rect x={L} y={T} width={w} height={BASE - T} fill={o.colour} stroke={INK} strokeWidth={3} />
        {n(floors).map((f) =>
          n(5).map((c) => {
            const r = pane(f, c);
            return <rect key={`${f}-${c}`} className={s.glass} x={r.x} y={r.y} width={r.w} height={r.h} stroke={INK} strokeWidth={1.6} />;
          }),
        )}
        {/* a cloud caught in the glass */}
        <path d={`M${L + 14} ${T + 150}q14-14 30-6q10-14 28-2q20-6 22 10M${L + 90} ${T + 250}q12-12 26-5q10-12 26 0`} stroke="#fbf6ec" strokeWidth={3} fill="none" strokeLinecap="round" opacity={0.75} />
        {/* somebody's plant, and somebody still working */}
        <path d={`M${L + 92} ${T + 54 + gap * 7 - 8}v-8M${L + 92} ${T + 54 + gap * 7 - 14}q-8-2-8-9M${L + 92} ${T + 54 + gap * 7 - 14}q8-2 8-9`} stroke="#5d7859" strokeWidth={2.6} fill="none" strokeLinecap="round" />
        <rect x={L + 8} y={T + 8} width={w - 16} height={38} fill="#fbf6ec" stroke={INK} strokeWidth={2.2} />
        <text x={L + w / 2} y={T + 35} textAnchor="middle" style={DISPLAY} fontSize={fit(o.name, w - 34, 26, 0.56).fontSize} fontWeight={700} fill={INK}>
          {o.name}
        </text>
        {/* lobby */}
        <rect x={L - 6} y={BASE - 108} width={w + 12} height={26} fill="#2b2a2c" stroke={INK} strokeWidth={2.4} />
        <svg x={L - 2} y={BASE - 106} width={w + 4} height={22} viewBox={`0 0 ${w + 4} 22`}>
          <text className={s.ticker} x={0} y={16} style={HAND} fontSize={17} fill="#f3db8c">
            {"FLAT WHITE ▲ 0.20   COOKIES ▲▲   UMBRELLAS ▲   PATIENCE ▼   MONDAYS ▼▼   FLAT WHITE ▲ 0.20   COOKIES ▲▲"}
          </text>
        </svg>
        <rect x={L} y={BASE - 82} width={w} height={82} fill={dark} stroke={INK} strokeWidth={2.4} />
        {[L + 12, L + w - 62].map((gx) => (
          <rect key={gx} className={s.glassWarm} x={gx} y={BASE - 74} width={50} height={64} stroke={INK} strokeWidth={2} />
        ))}
        <path d={`M${L + 20} ${BASE - 10}v-16h24v16M${L + 26} ${BASE - 26}q6-12 12 0`} stroke={INK} strokeWidth={2} fill="#93a98a" />
        <rect className={s.glass} x={L + w / 2 - 26} y={BASE - 76} width={52} height={76} stroke={INK} strokeWidth={2.4} />
        <path d={`M${L + w / 2} ${BASE - 76}V${BASE}M${L + w / 2 - 14} ${BASE - 70}V${BASE}M${L + w / 2 + 14} ${BASE - 70}V${BASE}`} stroke={INK} strokeWidth={1.6} />
      </g>
    ),
  };
}

/** A low, friendly office: big windows, sunflowers, a bench, a kettle always on. */
export function office(x: number, o: { name: string; colour: string; seed: number }): Drawn {
  const L = x + 14;
  const w = 300;
  const T = BASE - 216;
  const ups: Rect[] = n(4).map((i) => ({ x: L + 20 + i * 68, y: T + 30, w: 52, h: 58 }));
  const big: Rect = { x: L + 18, y: BASE - 84, w: 116, h: 70 };
  const right: Rect = { x: L + 214, y: BASE - 84, w: 68, h: 70 };
  return {
    lights: [...ups, big, right],
    trees: [{ x: L + w + 18, base: BASE - 2, r: 54, colour: "#8fa071", dark: "#5d7859", delay: -2 }],
    tag: { x: L + w / 2, y: T - 60 },
    plaque: { x: L + w / 2, y: T - 6 },
    door: L + 174,
    node: (
      <g>
        <rect x={L} y={T} width={w} height={BASE - T} fill="#f1e6cf" stroke={INK} strokeWidth={3} />
        <rect x={L} y={T} width={w} height={BASE - T} fill="url(#rv-render)" />
        <path d={`M${L - 8} ${T}q${w / 2 + 8}-34 ${w + 16} 0v10h-${w + 16}z`} fill={o.colour} stroke={INK} strokeWidth={2.8} strokeLinejoin="round" />
        {ups.map((r, i) => (
          <g key={i}>
            <rect x={r.x - 5} y={r.y - 5} width={r.w + 10} height={r.h + 10} fill={o.colour} stroke={INK} strokeWidth={2} />
            <rect className={s.glass} x={r.x} y={r.y} width={r.w} height={r.h} stroke={INK} strokeWidth={2} />
            <path d={`M${r.x + r.w / 2} ${r.y}v${r.h}`} stroke={INK} strokeWidth={1.4} />
            {i === 1 && <path d={`M${r.x + 6} ${r.y + r.h}v-14h12v14M${r.x + 12} ${r.y + 44}q-10-8-6-18M${r.x + 12} ${r.y + 44}q10-8 6-18M${r.x + 12} ${r.y + 44}v-24`} stroke="#5d7859" strokeWidth={2.4} fill="none" strokeLinecap="round" />}
            {i === 2 && <path d={`M${r.x + 28} ${r.y + r.h}v-12h16v12M${r.x + 44} ${r.y + 50}h5v6h-5M${r.x + 32} ${r.y + 40}q-3-5 0-9M${r.x + 39} ${r.y + 40}q-3-5 0-9`} stroke={INK} strokeWidth={1.8} fill="#fbf6ec" strokeLinecap="round" />}
          </g>
        ))}
        {/* name board */}
        <rect x={L + 14} y={BASE - 118} width={w - 28} height={30} rx={3} fill="#fbf6ec" stroke={INK} strokeWidth={2.4} />
        <text x={L + w / 2} y={BASE - 96} textAnchor="middle" style={HAND} fontSize={fit(o.name, w - 46, 27).fontSize} fontWeight={700} fill={INK}>
          {o.name}
        </text>
        <rect className={s.glass} {...{ x: big.x, y: big.y, width: big.w, height: big.h }} stroke={INK} strokeWidth={2.4} />
        {/* two chairs, two mugs: somebody to talk to */}
        <path d={`M${big.x + 14} ${BASE - 14}v-34q12-6 18 0v18h14v16M${big.x + 102} ${BASE - 14}v-34q-12-6-18 0v18h-14v16`} fill={o.colour} stroke={INK} strokeWidth={2} strokeLinejoin="round" />
        <path d={`M${big.x + 50} ${BASE - 34}h16M${big.x + 58} ${BASE - 34}v20`} stroke={INK} strokeWidth={2.4} strokeLinecap="round" />
        <path d={`M${big.x + 51} ${BASE - 42}h6v7h-6zM${big.x + 60} ${BASE - 42}h6v7h-6z`} fill="#fbf6ec" stroke={INK} strokeWidth={1.2} />
        <Door x={L + 154} y={BASE - 80} w={40} h={72} colour={o.colour} fan={false} />
        <rect className={s.glass} x={right.x} y={right.y} width={right.w} height={right.h} stroke={INK} strokeWidth={2.4} />
        <path d={`M${right.x + 12} ${right.y + 14}h44v28h-30l-8 8v-8h-6z`} fill="#fbf6ec" stroke={INK} strokeWidth={1.8} strokeLinejoin="round" />
        <path d={`M${right.x + 34} ${right.y + 36}c-12-8-10-16-4-16 3 0 4 3 4 3s1-3 4-3c6 0 8 8-4 16z`} fill="#d48a78" stroke={INK} strokeWidth={1.4} />
        {/* sunflowers along the wall */}
        {[0, 1, 2].map((i) => {
          const fx = L - 4 + i * 11;
          const fy = BASE - 52 - (i % 2) * 16;
          return (
            <g key={i}>
              <path d={`M${fx} ${BASE}V${fy}M${fx} ${BASE - 20}q8-2 9-9`} stroke="#5d7859" strokeWidth={2.6} fill="none" />
              <circle cx={fx} cy={fy} r={9} fill="#e9c46a" stroke={INK} strokeWidth={1.6} strokeDasharray="4 2" />
              <circle cx={fx} cy={fy} r={4} fill="#6b4a33" />
            </g>
          );
        })}
      </g>
    ),
  };
}

/* ───────────────────────── destinations ───────────────────────── */

export function radio(x: number, o: { name: string; seed: number }): Drawn {
  const L = x + 12;
  const w = 220;
  const T = BASE - 318;
  const ups: Rect[] = n(4).map((i) => ({ x: L + 28 + (i % 2) * 100, y: T + 34 + Math.floor(i / 2) * 84, w: 62, h: 56 }));
  const booth: Rect = { x: L + 16, y: BASE - 100, w: 126, h: 82 };
  const mast = L + 164;
  return {
    lights: [...ups, { ...booth, h: 30 }],
    trees: [],
    tag: { x: L + 84, y: T - 70 },
    door: L + 182,
    node: (
      <g>
        {/* the mast, and what comes off it */}
        <path d={`M${mast - 18} ${T - 14}L${mast} ${T - 118}L${mast + 18} ${T - 14}M${mast - 14} ${T - 38}h28M${mast - 10} ${T - 62}h20M${mast - 6} ${T - 86}h12M${mast - 14} ${T - 38}l24-24M${mast + 14} ${T - 38}l-24-24M${mast - 10} ${T - 62}l16-24M${mast + 10} ${T - 62}l-16-24`} stroke={INK} strokeWidth={2.2} fill="none" strokeLinecap="round" />
        <circle cx={mast} cy={T - 122} r={5} fill="#c4553f" stroke={INK} strokeWidth={1.8} />
        {[16, 28, 40].map((r, i) => (
          <path key={r} className={s.airwave} style={{ animationDelay: `${i * 0.35}s` }} d={`M${mast - r * 0.8} ${T - 122 - r * 0.6}a${r} ${r} 0 0 0 0 ${r * 1.2}M${mast + r * 0.8} ${T - 122 - r * 0.6}a${r} ${r} 0 0 1 0 ${r * 1.2}`} stroke="#a9553f" strokeWidth={2.8} fill="none" strokeLinecap="round" />
        ))}
        <Wall x={L} y={T} w={w} h={BASE - T} fill="#a95a40" />
        <rect x={L - 6} y={T - 14} width={w + 12} height={18} fill={STONE} stroke={INK} strokeWidth={2.4} />
        {ups.map((r, i) => (
          <Sash key={i} r={r} panes={4} />
        ))}
        {/* records in an upstairs window */}
        {[0, 1].map((i) => (
          <g key={i}>
            <circle cx={L + 46 + i * 24} cy={T + 72} r={13} fill="#2b2a2c" stroke={INK} strokeWidth={1.4} />
            <circle cx={L + 46 + i * 24} cy={T + 72} r={4.5} fill={i ? "#d8a748" : "#c4553f"} />
          </g>
        ))}
        <rect x={L} y={BASE - 136} width={w} height={136} fill="#2d3e57" stroke={INK} strokeWidth={3} />
        <text x={L + w / 2} y={BASE - 110} textAnchor="middle" style={DISPLAY} fontSize={fit(o.name, w - 24, 24, 0.54).fontSize} fontWeight={600} fontStyle="italic" fill="#f3e6c8">
          {o.name}
        </text>
        <rect className={s.glassWarm} x={booth.x} y={booth.y} width={booth.w} height={booth.h} stroke={INK} strokeWidth={2.5} />
        {/* the desk: two decks and a microphone */}
        <rect x={booth.x} y={BASE - 46} width={booth.w} height={28} fill="#8a5a3b" stroke={INK} strokeWidth={2} />
        {[26, 98].map((dx) => (
          <g key={dx} className={s.spin} style={{ transformOrigin: `${booth.x + dx}px ${BASE - 48}px` }}>
            <circle cx={booth.x + dx} cy={BASE - 48} r={17} fill="#2b2a2c" stroke={INK} strokeWidth={1.8} />
            <circle cx={booth.x + dx} cy={BASE - 48} r={6} fill="#c4553f" />
            <path d={`M${booth.x + dx} ${BASE - 62}v7`} stroke="#fbf6ec" strokeWidth={1.4} />
          </g>
        ))}
        <path d={`M${booth.x + 62} ${BASE - 46}v-16l10-10`} stroke={INK} strokeWidth={2.4} fill="none" strokeLinecap="round" />
        <rect x={booth.x + 66} y={BASE - 86} width={13} height={19} rx={6} fill="#b7ad9b" stroke={INK} strokeWidth={1.8} transform={`rotate(32 ${booth.x + 72} ${BASE - 76})`} />
        <rect x={L + 160} y={BASE - 96} width={42} height={96} fill="#1f2c40" stroke={INK} strokeWidth={2.4} />
        <rect className={s.glass} x={L + 168} y={BASE - 86} width={26} height={34} stroke={INK} strokeWidth={1.8} />
        <g className={s.onair}>
          <rect x={L + 154} y={BASE - 162} width={60} height={22} rx={3} fill="#c4553f" stroke={INK} strokeWidth={2.2} />
          <text x={L + 184} y={BASE - 146} textAnchor="middle" style={HAND} fontSize={17} fontWeight={700} fill="#fbf6ec">
            on air
          </text>
        </g>
      </g>
    ),
  };
}

export function cinema(x: number, o: { name: string; showing: string; note: string }): Drawn {
  const L = x + 20;
  const w = 390;
  const T = BASE - 300;
  const c = L + w / 2;
  const cream = "#ecdcb8";
  const foyer: Rect = { x: c - 92, y: BASE - 88, w: 184, h: 88 };
  const show = o.showing || "nothing on yet";
  return {
    lights: [{ x: foyer.x + 4, y: foyer.y + 4, w: foyer.w - 8, h: foyer.h - 10 }, { x: c - 30, y: T + 22, w: 60, h: 86 }],
    trees: [],
    tag: { x: c, y: T - 130 },
    door: c,
    node: (
      <g>
        <rect x={L} y={T + 70} width={w} height={BASE - T - 70} fill="#b4694a" stroke={INK} strokeWidth={3} />
        <rect x={L} y={T + 70} width={w} height={BASE - T - 70} fill="url(#rv-bricks)" />
        {/* stepped front */}
        <path d={`M${c - 130} ${BASE}V${T + 40}h34V${T}h30V${T - 34}h132V${T}h30v40h34V${BASE}Z`} fill={cream} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
        {[-112, -80, -48, 48, 80, 112].map((dx) => (
          <path key={dx} d={`M${c + dx} ${T + (Math.abs(dx) > 100 ? 56 : Math.abs(dx) > 70 ? 18 : -18)}V${BASE - 150}`} stroke="#c46c45" strokeWidth={5} strokeLinecap="round" />
        ))}
        <path d={`M${c - 30} ${T + 108}V${T + 34}a30 30 0 0 1 60 0v74z`} className={s.glassWarm} stroke={INK} strokeWidth={2.6} />
        <path d={`M${c} ${T + 4}v104M${c - 30} ${T + 40}h60M${c - 30} ${T + 74}h60`} stroke={INK} strokeWidth={1.6} />
        {/* name in lights along the top */}
        <rect x={c - 148} y={T - 78} width={296} height={44} fill="#8a3b2b" stroke={INK} strokeWidth={3} />
        {n(15).map((i) => (
          <circle key={i} className={s.bulb} style={{ animationDelay: `${(i % 3) * 0.4}s` }} cx={c - 140 + i * 20} cy={T - 80} r={4} fill="#f3db8c" stroke={INK} strokeWidth={1.2} />
        ))}
        <text x={c} y={T - 46} textAnchor="middle" style={DISPLAY} fontSize={fit(o.name, 264, 31, 0.56).fontSize} fontWeight={700} fontStyle="italic" fill="#f3e6c8">
          {o.name}
        </text>
        {/* the marquee, with whatever we're watching */}
        <path d={`M${c - 168} ${BASE - 160}h336l14 60h-364z`} fill="#2b2a2c" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
        <rect x={c - 152} y={BASE - 152} width={304} height={44} fill="#fbf6ec" stroke={INK} strokeWidth={2} />
        <path d={`M${c - 152} ${BASE - 130}h304`} stroke="rgba(59,43,34,.25)" strokeWidth={1.2} />
        <text x={c} y={BASE - 135} textAnchor="middle" style={HAND} fontSize={16} fontWeight={700} fill="#a9553f">
          {o.note}
        </text>
        <text x={c} y={BASE - 113} textAnchor="middle" style={DISPLAY} fontSize={fit(show, 284, 20, 0.54).fontSize} fontWeight={700} fill={INK}>
          {show}
        </text>
        {n(18).map((i) => (
          <circle key={i} className={s.bulb} style={{ animationDelay: `${(i % 3) * 0.4}s` }} cx={c - 174 + i * 20.5} cy={BASE - 99} r={3.6} fill="#f3db8c" stroke={INK} strokeWidth={1.1} />
        ))}
        {/* foyer */}
        <rect className={s.glassWarm} x={foyer.x} y={foyer.y} width={foyer.w} height={foyer.h} stroke={INK} strokeWidth={2.6} />
        {[-46, 0, 46].map((dx) => (
          <path key={dx} d={`M${c + dx} ${BASE - 88}V${BASE}`} stroke={INK} strokeWidth={2.4} />
        ))}
        {[-52, -40, 40, 52, -6, 6].map((dx) => (
          <path key={dx} d={`M${c + dx} ${BASE - 52}v18`} stroke="#d8a748" strokeWidth={3.4} strokeLinecap="round" />
        ))}
        {/* posters */}
        {[
          { px: L + 12, a: "#33465b", art: "M8 50l12-26 10 14 8-10 10 22zM36 18a5 5 0 1 0 .1 0" },
          { px: L + w - 68, a: "#c46c45", art: "M28 14c14 10 10 26 0 40-10-14-14-30 0-40M18 58h20" },
        ].map((p) => (
          <g key={p.px} transform={`translate(${p.px} ${BASE - 88})`}>
            <rect width={56} height={74} fill="#2b2a2c" stroke={INK} strokeWidth={2.2} />
            <rect x={5} y={5} width={46} height={64} fill={p.a} stroke={INK} strokeWidth={1.4} />
            <path d={p.art} fill="#f3db8c" stroke={INK} strokeWidth={1.2} strokeLinejoin="round" />
          </g>
        ))}
      </g>
    ),
  };
}

/** The bakery that got out of hand. Sawtooth roof, one enormous oven, a belt. */
export function crumbWorks(x: number, o: { name: string; baked: string; trophy: boolean }): Drawn {
  const L = x + 16;
  const w = 350;
  const T = BASE - 196;
  const belt: Rect = { x: L + 18, y: BASE - 92, w: 224, h: 70 };
  return {
    lights: [belt, ...n(4).map((i) => ({ x: L + 7 + i * 84, y: T - 41, w: 26, h: 34 }))],
    trees: [],
    tag: { x: L + 150, y: T - 100 },
    door: L + 296,
    node: (
      <g>
        {/* chimney puffing biscuits */}
        <path d={`M${L + 292} ${T}l6-170h40l6 170z`} fill="#b25f45" stroke={INK} strokeWidth={2.8} strokeLinejoin="round" />
        <path d={`M${L + 292} ${T}l6-170h40l6 170z`} fill="url(#rv-bricks)" />
        <rect x={L + 292} y={T - 182} width={52} height={14} fill={STONE} stroke={INK} strokeWidth={2.2} />
        {n(3).map((i) => (
          <g key={i} className={s.puff} style={{ animationDelay: `${-i * 2.2}s` }}>
            <circle cx={L + 318} cy={T - 200} r={17} fill="#e9d2a4" stroke={INK} strokeWidth={2.2} />
            <path d={`M${L + 310} ${T - 206}l3 2M${L + 322} ${T - 208}l3 2M${L + 318} ${T - 196}l3 2M${L + 309} ${T - 194}l2 2`} stroke={INK} strokeWidth={3.4} strokeLinecap="round" />
          </g>
        ))}
        {/* sawtooth roof */}
        {n(4).map((i) => (
          <g key={i}>
            <path d={`M${L + i * 84} ${T}V${T - 58}L${L + (i + 1) * 84} ${T}Z`} fill="#5d5e69" stroke={INK} strokeWidth={2.6} strokeLinejoin="round" />
            <rect className={s.glass} x={L + 6 + i * 84} y={T - 42} width={28} height={36} stroke={INK} strokeWidth={1.8} />
            <path d={`M${L + 20 + i * 84} ${T - 42}v36`} stroke={INK} strokeWidth={1.2} />
          </g>
        ))}
        {o.trophy && (
          <g>
            <path d={`M${L + 126} ${T - 10}v-40M${L + 170} ${T - 10}v-40`} stroke={INK} strokeWidth={5} />
            <circle cx={L + 148} cy={T - 78} r={46} fill="#d6a24a" stroke={INK} strokeWidth={3} />
            <path d={`M${L + 112} ${T - 64}a46 46 0 0 0 56 24`} stroke="#a1762a" strokeWidth={5} fill="none" strokeLinecap="round" />
            {[[-18, -16], [10, -24], [22, 4], [-6, 6], [-26, 12], [6, 26]].map(([dx, dy], i) => (
              <path key={i} d={`M${L + 148 + dx} ${T - 78 + dy}l7-2 3 6-6 4-5-3z`} fill="#4a2f22" stroke={INK} strokeWidth={1.4} strokeLinejoin="round" />
            ))}
          </g>
        )}
        <Wall x={L} y={T} w={w} h={BASE - T} fill="#b8694d" />
        <rect x={L + 10} y={T + 14} width={w - 20} height={54} fill="#f3e6c8" stroke={INK} strokeWidth={2.6} />
        <text x={L + w / 2} y={T + 47} textAnchor="middle" style={DISPLAY} fontSize={fit(o.name, 264, 31, 0.56).fontSize} fontWeight={700} letterSpacing="0.02em" fill="#8a3b2b">
          {o.name}
        </text>
        <text x={L + w / 2} y={T + 63} textAnchor="middle" style={HAND} fontSize={15} fill={INK}>
          {o.baked}
        </text>
        {/* the belt */}
        <rect className={s.glassWarm} x={belt.x} y={belt.y} width={belt.w} height={belt.h} stroke={INK} strokeWidth={2.6} />
        <svg x={belt.x + 1} y={belt.y + 1} width={belt.w - 2} height={belt.h - 2} viewBox={`0 0 ${belt.w - 2} ${belt.h - 2}`}>
          <g className={s.belt}>
            {n(10).map((i) => (
              <g key={i} transform={`translate(${i * 36 - 36} 42)`}>
                <circle r={13} fill={i % 3 === 1 ? "#8a5a3b" : "#d6a24a"} stroke={INK} strokeWidth={1.8} />
                <circle cx={-4} cy={-4} r={2} fill={INK} />
                <circle cx={5} cy={-1} r={2} fill={INK} />
                <circle cx={-2} cy={5} r={1.8} fill={INK} />
              </g>
            ))}
          </g>
          <rect x={-2} y={54} width={belt.w + 4} height={9} fill="#3f3a3a" stroke={INK} strokeWidth={1.8} />
        </svg>
        <path d={`M${belt.x + 74} ${belt.y}v${belt.h}M${belt.x + 150} ${belt.y}v${belt.h}`} stroke={INK} strokeWidth={1.8} />
        {/* loading door */}
        <rect x={L + 262} y={BASE - 96} width={68} height={96} fill="#8a3b2b" stroke={INK} strokeWidth={2.6} />
        <path d={`M${L + 296} ${BASE - 96}V${BASE}M${L + 266} ${BASE - 92}l26 88M${L + 326} ${BASE - 92}l-26 88`} stroke={INK} strokeWidth={1.8} />
        {/* sacks */}
        <path d={`M${L + 236} ${BASE}c-6-14-2-28 2-32l-4-8h28l-4 8c6 6 8 20 2 32z`} fill="#e8dcc5" stroke={INK} strokeWidth={2.2} strokeLinejoin="round" />
        <text x={L + 249} y={BASE - 10} textAnchor="middle" style={HAND} fontSize={12} fontWeight={700} fill={INK}>
          flour
        </text>
      </g>
    ),
  };
}

export function postOffice(x: number, o: { name: string }): Drawn {
  const L = x + 14;
  const w = 256;
  const T = BASE - 220;
  const c = L + w / 2;
  const wins: Rect[] = [
    { x: L + 24, y: BASE - 108, w: 54, h: 78 },
    { x: L + w - 78, y: BASE - 108, w: 54, h: 78 },
    { x: L + 30, y: T + 36, w: 42, h: 44 },
    { x: L + w - 72, y: T + 36, w: 42, h: 44 },
  ];
  return {
    lights: wins,
    trees: [],
    tag: { x: c, y: T - 110 },
    door: c,
    node: (
      <g>
        <Wall x={L} y={T} w={w} h={BASE - T} fill="#a4513b" />
        <path d={`M${L - 8} ${T}h${w + 16}v-14h-${w + 16}z`} fill={STONE} stroke={INK} strokeWidth={2.4} />
        <path d={`M${c - 58} ${T - 14}V${T - 50}L${c} ${T - 82}L${c + 58} ${T - 50}V${T - 14}Z`} fill="#a4513b" stroke={INK} strokeWidth={2.8} strokeLinejoin="round" />
        <circle cx={c} cy={T - 42} r={21} fill="#fbf6ec" stroke={INK} strokeWidth={2.6} />
        <path d={`M${c} ${T - 42}v-13M${c} ${T - 42}l9 5`} stroke={INK} strokeWidth={2.6} strokeLinecap="round" />
        {wins.map((r, i) => (
          <Sash key={i} r={r} panes={4} />
        ))}
        <path d={`M${c - 30} ${BASE - 88}v88h60v-88a30 22 0 0 0-60 0z`} fill={STONE} stroke={INK} strokeWidth={2.4} />
        <path d={`M${c - 20} ${BASE}v-78a20 16 0 0 1 40 0v78z`} fill="#b03a2b" stroke={INK} strokeWidth={2.4} />
        <path d={`M${c} ${BASE - 92}v92`} stroke={INK} strokeWidth={1.8} />
        <rect x={L + 10} y={T + 96} width={w - 20} height={30} fill="#b03a2b" stroke={INK} strokeWidth={2.4} />
        <text x={c} y={T + 118} textAnchor="middle" style={DISPLAY} fontSize={fit(o.name, 168, 20, 0.85).fontSize} fontWeight={600} letterSpacing="0.14em" fill="#f6e3b4">
          {o.name.toUpperCase()}
        </text>
        {/* a stamp */}
        <path d={`M${c - 17} ${T + 34}h34v44h-34z`} fill="#fbf6ec" stroke={INK} strokeWidth={2} strokeDasharray="4 2.5" />
        <path d={`M${c - 11} ${T + 40}h22v32h-22z`} fill="#7fa3a0" stroke={INK} strokeWidth={1.4} />
        <path d={`M${c - 8} ${T + 66}c2-14 6-20 10-20s4 6 2 8 4 8 4 12z`} fill="#fbf6ec" stroke={INK} strokeWidth={1.2} strokeLinejoin="round" />
        {/* a bicycle, resting */}
        <g transform={`translate(${L + w - 54} ${BASE - 31})`}>
          <circle cx={-16} cy={16} r={14} fill="none" stroke={INK} strokeWidth={2.2} />
          <circle cx={28} cy={16} r={14} fill="none" stroke={INK} strokeWidth={2.2} />
          <path d="M-16 16l12-22h24l8 22M-4 -6l10 22 14-22M6 16h-22M-8 -10h10M20 -6l-2-8h9" stroke="#b03a2b" strokeWidth={3} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M18 -22h18l-3 12h-12z" fill="#c9a06e" stroke={INK} strokeWidth={1.8} />
        </g>
      </g>
    ),
  };
}

export function townHall(x: number, o: { name: string }): Drawn {
  const L = x + 24;
  const w = 400;
  const T = BASE - 210;
  const c = L + w / 2;
  const green = "#7fa595";
  const wins: Rect[] = [0, 1, 4, 5].map((i) => ({ x: L + 20 + i * 64, y: T + 34, w: 38, h: 72 }));
  return {
    lights: wins,
    trees: [],
    tag: { x: c, y: T - 60 },
    door: c,
    node: (
      <g>
        {/* dome on a drum */}
        <rect x={c - 52} y={T - 104} width={104} height={112} fill="#e6dcc6" stroke={INK} strokeWidth={2.8} />
        {n(5).map((i) => (
          <path key={i} d={`M${c - 42 + i * 18} ${T - 34}v-50a6 6 0 0 1 12 0v50z`} fill="#b9ae96" stroke={INK} strokeWidth={1.6} />
        ))}
        <rect x={c - 60} y={T - 114} width={120} height={12} fill={STONE} stroke={INK} strokeWidth={2.2} />
        <path d={`M${c - 54} ${T - 114}c0-62 34-84 54-84s54 22 54 84z`} fill={green} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
        <path d={`M${c - 32} ${T - 114}c0-48 18-72 32-82M${c + 32} ${T - 114}c0-48-18-72-32-82M${c} ${T - 196}v82`} stroke="#4f7264" strokeWidth={2} fill="none" />
        <path d={`M${c - 10} ${T - 198}v-20h20v20M${c - 12} ${T - 218}q12-18 24 0z`} fill={green} stroke={INK} strokeWidth={2.4} />
        <path d={`M${c} ${T - 226}v-40`} stroke={INK} strokeWidth={2.6} />
        <g className={s.flag}>
          <path d={`M${c} ${T - 264}h40l-8 10 8 10h-40z`} fill="#c4553f" stroke={INK} strokeWidth={2} strokeLinejoin="round" />
        </g>
        {/* corner domes */}
        {[L + 24, L + w - 24].map((tx) => (
          <g key={tx}>
            <rect x={tx - 20} y={T - 44} width={40} height={44} fill="#e6dcc6" stroke={INK} strokeWidth={2.4} />
            <path d={`M${tx - 22} ${T - 44}c0-26 12-38 22-38s22 12 22 38z`} fill={green} stroke={INK} strokeWidth={2.4} />
            <path d={`M${tx} ${T - 82}v-12`} stroke={INK} strokeWidth={2.4} strokeLinecap="round" />
          </g>
        ))}
        <rect x={L} y={T} width={w} height={BASE - T} fill="#e6dcc6" stroke={INK} strokeWidth={3} />
        <rect x={L} y={T} width={w} height={BASE - T} fill="url(#rv-ashlar)" />
        <path d={`M${L - 8} ${T + 2}h${w + 16}M${L - 4} ${T + 12}h${w + 8}`} stroke={INK} strokeWidth={2.4} />
        {wins.map((r, i) => (
          <g key={i}>
            <path d={`M${r.x - 6} ${r.y - 6}q${r.w / 2 + 6}-16 ${r.w + 12} 0z`} fill="#d4c6a8" stroke={INK} strokeWidth={2} />
            <rect className={s.glass} x={r.x} y={r.y} width={r.w} height={r.h} stroke={INK} strokeWidth={2.2} />
            <path d={`M${r.x + r.w / 2} ${r.y}v${r.h}M${r.x} ${r.y + r.h / 2}h${r.w}`} stroke={INK} strokeWidth={1.4} />
            <path d={`M${r.x - 4} ${BASE - 70}h${r.w + 8}v46h-${r.w + 8}z`} fill="#b9ae96" stroke={INK} strokeWidth={1.8} />
          </g>
        ))}
        {/* portico */}
        <path d={`M${c - 84} ${T + 26}L${c} ${T - 22}L${c + 84} ${T + 26}Z`} fill="#ddcfb2" stroke={INK} strokeWidth={2.8} strokeLinejoin="round" />
        <circle cx={c} cy={T + 8} r={10} fill="#fbf6ec" stroke={INK} strokeWidth={2} />
        <path d={`M${c} ${T + 8}v-6M${c} ${T + 8}l5 2`} stroke={INK} strokeWidth={1.6} strokeLinecap="round" />
        <rect x={c - 84} y={T + 26} width={168} height={26} fill="#ddcfb2" stroke={INK} strokeWidth={2.4} />
        <text x={c} y={T + 45} textAnchor="middle" style={DISPLAY} fontSize={fit(o.name, 140, 15, 0.9).fontSize} letterSpacing="0.06em" fontWeight={600} fill={INK}>
          {o.name.toUpperCase()}
        </text>
        <path d={`M${c - 24} ${BASE - 20}v-92a24 20 0 0 1 48 0v92z`} fill="#3a2a20" stroke={INK} strokeWidth={2.4} />
        <path d={`M${c} ${BASE - 130}v110`} stroke={INK} strokeWidth={1.6} />
        {[-78, -44, 28, 62].map((dx) => (
          <rect key={dx} x={c + dx} y={T + 52} width={16} height={BASE - T - 72} fill="#efe6d2" stroke={INK} strokeWidth={2.2} />
        ))}
        {[0, 1, 2].map((i) => (
          <rect key={i} x={c - 90 - i * 10} y={BASE - 20 + i * 8} width={180 + i * 20} height={8} fill="#d4c6a8" stroke={INK} strokeWidth={1.8} />
        ))}
      </g>
    ),
  };
}

/** Railings, a gate, a pond with opinions, and a bandstand. */
export function park(x: number, o: { name: string; season: "spring" | "summer" | "autumn" | "winter" }): Drawn {
  const w = 1080;
  const gate = x + 150;
  const pond = x + 470;
  const band = x + 800;
  const flowers = { spring: ["#f3db8c", "#e8c5d8", "#fbf6ec"], summer: ["#c4553f", "#e9c46a", "#d48a78"], autumn: ["#c46c45", "#a1762a", "#d6a24a"], winter: ["#fbf6ec", "#dfe6e6", "#fbf6ec"] }[o.season];
  return {
    lights: [],
    trees: [
      { x: x + 40, base: BASE, r: 92, colour: "#8fa071", dark: "#5d7859", delay: -1 },
      { x: x + 300, base: BASE - 18, r: 74, colour: "#a8b07f", dark: "#6f7d55", delay: -3 },
      { x: x + 660, base: BASE - 14, r: 88, colour: "#d6a24a", dark: "#a1762a", delay: -5 },
      { x: x + 960, base: BASE - 10, r: 80, colour: "#8fa071", dark: "#5d7859", delay: -2 },
      { x: x + 1050, base: BASE, r: 62, colour: "#c46c45", dark: "#8f4429", delay: -4 },
    ],
    tag: { x: gate, y: 436 },
    door: gate,
    node: (
      <g>
        <path d={`M${x} ${BASE}V${BASE - 62}c120-34 240-30 380-18s300-22 420-12 200-4 280 14V${BASE}Z`} fill="#9fb07a" stroke={INK} strokeWidth={2.6} />
        <path d={`M${x} ${BASE}V${BASE - 62}c120-34 240-30 380-18s300-22 420-12 200-4 280 14V${BASE}Z`} fill="url(#rv-grass)" />
        {/* bandstand */}
        <g>
          <path d={`M${band - 90} ${BASE - 108}L${band} ${BASE - 168}L${band + 90} ${BASE - 108}Z`} fill="#2f5a4e" stroke={INK} strokeWidth={2.8} strokeLinejoin="round" />
          <path d={`M${band} ${BASE - 168}v-18M${band - 44} ${BASE - 108}L${band} ${BASE - 168}L${band + 44} ${BASE - 108}`} stroke={INK} strokeWidth={2} fill="none" />
          <circle cx={band} cy={BASE - 190} r={5} fill="#d8a748" stroke={INK} strokeWidth={1.6} />
          <path d={n(9).map((i) => `M${band - 90 + i * 20} ${BASE - 108}q10 14 20 0`).join("")} fill="#f6ecd8" stroke={INK} strokeWidth={1.8} />
          {[-76, -28, 28, 76].map((dx) => (
            <path key={dx} d={`M${band + dx} ${BASE - 102}v72`} stroke="#fbf6ec" strokeWidth={6} />
          ))}
          {[-76, -28, 28, 76].map((dx) => (
            <path key={dx} d={`M${band + dx - 4} ${BASE - 102}v72M${band + dx + 4} ${BASE - 102}v72`} stroke={INK} strokeWidth={1.6} />
          ))}
          <path d={`M${band - 80} ${BASE - 52}h160M${n(15).map((i) => `${band - 74 + i * 10.6} ${BASE - 52}v20`).join("M")}`} stroke={INK} strokeWidth={1.6} />
          <path d={`M${band - 96} ${BASE - 30}h192v16h-192z`} fill={STONE} stroke={INK} strokeWidth={2.4} />
        </g>
        {/* the pond */}
        <ellipse cx={pond} cy={BASE - 30} rx={136} ry={24} className={s.sea} stroke={INK} strokeWidth={2.6} />
        <path className={s.waves} d={`M${pond - 90} ${BASE - 30}q10-5 20 0t20 0M${pond + 30} ${BASE - 22}q10-5 20 0t20 0M${pond - 10} ${BASE - 42}q8-4 16 0t16 0`} stroke="#fbf6ec" strokeWidth={2} fill="none" strokeLinecap="round" />
        <g className={s.paddle}>
          {[0, 1, 2].map((i) => (
            <g key={i} transform={`translate(${pond - 40 + i * 30} ${BASE - 34 + (i % 2) * 5}) scale(${i ? 0.62 : 1})`}>
              <path d="M-16 0c2 10 24 10 28-2 2-5-2-7-6-5-6 3-12 4-22 7z" fill={i ? "#e9c46a" : "#8a6a4e"} stroke={INK} strokeWidth={2} strokeLinejoin="round" />
              <circle cx={12} cy={-9} r={6.5} fill={i ? "#e9c46a" : "#2f5a4e"} stroke={INK} strokeWidth={2} />
              <path d="M18 -9l8 2-8 2z" fill="#d48a3d" stroke={INK} strokeWidth={1.4} strokeLinejoin="round" />
              <circle cx={13} cy={-11} r={1.4} fill={i ? INK : "#fbf6ec"} />
            </g>
          ))}
        </g>
        <path d={`M${pond + 110} ${BASE - 34}q2-30-4-46M${pond + 118} ${BASE - 32}q2-24 8-40M${pond + 102} ${BASE - 30}q-4-20-12-30`} stroke="#5d7859" strokeWidth={2.6} fill="none" strokeLinecap="round" />
        <path d={`M${pond + 106} ${BASE - 86}v12M${pond + 127} ${BASE - 78}v12`} stroke="#6b4a33" strokeWidth={5} strokeLinecap="round" />
        {/* flower beds */}
        {[x + 236, x + 900].map((fx) => (
          <g key={fx}>
            <path d={`M${fx - 46} ${BASE - 6}q46-30 92 0z`} fill="#6f8a57" stroke={INK} strokeWidth={2} />
            {n(9).map((i) => (
              <circle key={i} cx={fx - 36 + i * 9} cy={BASE - 12 - Math.sin((i / 8) * Math.PI) * 10} r={4.4} fill={flowers[i % 3]} stroke={INK} strokeWidth={1.2} />
            ))}
          </g>
        ))}
        {/* railings either side of the gate */}
        {[[x, gate - 56], [gate + 56, x + w]].map(([a, b], j) => (
          <g key={j}>
            <path d={`M${a} ${BASE - 30}H${b}M${a} ${BASE - 8}H${b}`} stroke="#2e3b36" strokeWidth={3} />
            <path d={n(Math.floor((b - a) / 14)).map((i) => `M${a + 8 + i * 14} ${BASE}v-38`).join("")} stroke="#2e3b36" strokeWidth={2.4} strokeLinecap="round" />
          </g>
        ))}
        {[gate - 56, gate + 56].map((gx) => (
          <g key={gx}>
            <rect x={gx - 11} y={BASE - 88} width={22} height={88} fill="#cbb896" stroke={INK} strokeWidth={2.4} />
            <rect x={gx - 15} y={BASE - 96} width={30} height={10} fill={STONE} stroke={INK} strokeWidth={2} />
            <circle cx={gx} cy={BASE - 104} r={8} fill={STONE} stroke={INK} strokeWidth={2} />
          </g>
        ))}
        <path d={`M${gate - 56} ${BASE - 108}q56-50 112 0`} stroke="#2e3b36" strokeWidth={5} fill="none" />
        <rect x={gate - 48} y={BASE - 150} width={96} height={30} rx={3} fill="#2f5a4e" stroke={INK} strokeWidth={2.4} />
        <text x={gate} y={BASE - 128} textAnchor="middle" style={HAND} fontSize={fit(o.name, 86, 25).fontSize} fontWeight={700} fill="#f3e6c8">
          {o.name}
        </text>
      </g>
    ),
  };
}

export function surfShack(x: number, o: { name: string }): Drawn {
  const L = x + 60;
  const w = 220;
  const T = BASE - 150;
  return {
    lights: [{ x: L + 20, y: T + 46, w: 110, h: 48 }],
    trees: [],
    tag: { x: L + w / 2, y: T - 96 },
    door: L + 176,
    node: (
      <g>
        {/* a wonky tin roof */}
        <path d={`M${L - 22} ${T + 8}L${L + 18} ${T - 54}H${L + w + 4}L${L + w + 26} ${T + 2}Z`} fill="#8fa9a6" stroke={INK} strokeWidth={2.8} strokeLinejoin="round" />
        <path d={n(13).map((i) => `M${L + 26 + i * 15.5} ${T - 52}l${-28 + i * 4.2} 56`).join("")} stroke="rgba(59,43,34,.35)" strokeWidth={1.6} />
        <rect x={L} y={T} width={w} height={BASE - T - 12} fill="#d9a878" stroke={INK} strokeWidth={2.8} />
        <path d={n(6).map((i) => `M${L} ${T + 22 + i * 20}h${w}`).join("")} stroke="rgba(59,43,34,.3)" strokeWidth={1.6} />
        <path d={`M${L + 14} ${BASE - 12}v12M${L + w - 14} ${BASE - 12}v12M${L + w / 2} ${BASE - 12}v12`} stroke={INK} strokeWidth={6} />
        {/* hatch and counter */}
        <rect x={L + 20} y={T + 46} width={110} height={48} className={s.glassWarm} stroke={INK} strokeWidth={2.4} />
        <path d={`M${L + 14} ${T + 46}l8-24h106l8 24z`} fill="url(#rv-awn-3)" stroke={INK} strokeWidth={2.2} strokeLinejoin="round" />
        <rect x={L + 12} y={T + 92} width={126} height={9} fill="#8a5a3b" stroke={INK} strokeWidth={2} />
        <path d={`M${L + 34} ${T + 92}v-14h12v14M${L + 60} ${T + 92}v-22h9v22M${L + 92} ${T + 92}v-12h20v12`} fill="#fbf6ec" stroke={INK} strokeWidth={1.6} />
        <rect x={L + 156} y={T + 40} width={42} height={BASE - T - 52} fill="#33465b" stroke={INK} strokeWidth={2.4} />
        <circle cx={L + 177} cy={T + 62} r={9} className={s.glass} stroke={INK} strokeWidth={2} />
        <g transform={`rotate(-3 ${L + w / 2} ${T - 30})`}>
          <path d={`M${L + 20} ${T - 46}h176l12 15-12 15h-176l10-15z`} fill="#fbf6ec" stroke={INK} strokeWidth={2.4} strokeLinejoin="round" />
          <text x={L + w / 2 + 4} y={T - 24} textAnchor="middle" style={HAND} fontSize={fit(o.name, 170, 26).fontSize} fontWeight={700} fill="#33465b">
            {o.name}
          </text>
        </g>
        {/* boards */}
        {[
          { dx: -34, c: "#c4553f", r: -8, h: 124 },
          { dx: w + 26, c: "#e9c46a", r: 7, h: 138 },
          { dx: w + 54, c: "#7fa3a0", r: 11, h: 112 },
        ].map((b) => (
          <g key={b.dx} transform={`translate(${L + b.dx} ${BASE}) rotate(${b.r})`}>
            <path d={`M0 0c-16-${b.h * 0.3}-16-${b.h * 0.75} 0-${b.h}c16 ${b.h * 0.25} 16 ${b.h * 0.7} 0 ${b.h}z`} fill={b.c} stroke={INK} strokeWidth={2.4} />
            <path d={`M0 -4V-${b.h - 8}`} stroke="#fbf6ec" strokeWidth={2} />
          </g>
        ))}
      </g>
    ),
  };
}

export function beach(x: number): Drawn {
  const w = 1000;
  return {
    lights: [],
    trees: [],
    tag: { x: x + 380, y: 470 },
    door: x + 380,
    node: (
      <g>
        {/* dunes */}
        <path d={`M${x - 40} ${BASE}c60-44 130-30 190-22s120-34 200-20 150 20 230 4 170-26 250-4 120 22 180 42z`} fill="#ead9ae" stroke={INK} strokeWidth={2.4} strokeLinejoin="round" />
        <path d={n(7).map((i) => `M${x + 30 + i * 140} ${BASE - 18 - (i % 3) * 5}q-4-18-12-24M${x + 30 + i * 140} ${BASE - 18 - (i % 3) * 5}q2-18 2-28M${x + 30 + i * 140} ${BASE - 18 - (i % 3) * 5}q6-14 14-20`).join("")} stroke="#7f8f57" strokeWidth={2.4} fill="none" strokeLinecap="round" />
        {/* parasol, towel, windbreak, sandcastle */}
        <path d={`M${x + 210} ${BASE}v-104`} stroke={INK} strokeWidth={3.4} />
        <path d={`M${x + 148} ${BASE - 88}q62-56 124 0q-16 10-31 0q-16 10-31 0q-16 10-31 0q-16 10-31 0z`} fill="url(#rv-awn-2)" stroke={INK} strokeWidth={2.6} strokeLinejoin="round" />
        <path d={`M${x + 160} ${BASE - 12}h80l10 10h-100z`} fill="#bed4de" stroke={INK} strokeWidth={2} />
        <path d={`M${x + 470} ${BASE}v-54M${x + 520} ${BASE + 2}v-58M${x + 570} ${BASE}v-54M${x + 620} ${BASE + 2}v-58`} stroke={INK} strokeWidth={3} strokeLinecap="round" />
        <path d={`M${x + 470} ${BASE - 48}q25 8 50-2t50 2 50-2v38q-25 6-50 0t-50 0-50 2z`} fill="url(#rv-awn-3)" stroke={INK} strokeWidth={2.2} />
        <path d={`M${x + 336} ${BASE}l6-26h10v-12h10v12h12v-18h12v18h12v-12h10v12h10l6 26z`} fill="#dcc48c" stroke={INK} strokeWidth={2.2} strokeLinejoin="round" />
        <path d={`M${x + 380} ${BASE - 40}v-16l14 5-14 5`} fill="#c4553f" stroke={INK} strokeWidth={1.6} strokeLinejoin="round" />
        {/* lighthouse */}
        <path d={`M${x + 846} ${BASE}c20-26 140-26 160 0z`} fill="#4e4b52" stroke={INK} strokeWidth={2.4} />
        <path d={`M${x + 892} ${BASE - 18}l10-176h48l10 176z`} fill="#fbf6ec" stroke={INK} strokeWidth={2.8} strokeLinejoin="round" />
        <path d={`M${x + 895} ${BASE - 66}l3-42h56l3 42zM${x + 899} ${BASE - 136}l2-34h50l2 34z`} fill="#c4553f" stroke={INK} strokeWidth={1.8} />
        <path d={`M${x + 896} ${BASE - 194}h60M${x + 906} ${BASE - 194}v-28h40v28`} className={s.glassWarm} stroke={INK} strokeWidth={2.4} />
        <path d={`M${x + 900} ${BASE - 222}q26-30 52 0z`} fill="#33465b" stroke={INK} strokeWidth={2.4} />
        <path className={s.beam} d={`M${x + 926} ${BASE - 210}l-330-46v76zM${x + 926} ${BASE - 210}l90-18v36z`} fill="#ffe7a8" />
        {/* gulls */}
        <path className={s.bird} d={`M${x + 420} 330q9-9 18 0q9-9 18 0M${x + 480} 372q7-7 14 0q7-7 14 0M${x + 700} 340q8-8 16 0q8-8 16 0`} stroke={INK} strokeWidth={2.4} fill="none" strokeLinecap="round" />
        <g transform={`translate(${x + 690} ${BASE - 24})`}>
          <path d="M-14 0c0-14 16-18 24-10l10-2-8 8c0 10-20 12-26 4z" fill="#fbf6ec" stroke={INK} strokeWidth={2} strokeLinejoin="round" />
          <path d="M-12 -2l-12 2 12 3M-2 8v10M4 8v10" stroke={INK} strokeWidth={2} fill="none" />
          <circle cx={9} cy={-9} r={1.4} fill={INK} />
        </g>
      </g>
    ),
  };
}

/* ───────────────────────── boards ───────────────────────── */

/** A hand-painted name board on two stakes, for houses and the like. */
export function NameBoard({ x, text }: { x: number; text: string }) {
  const w = Math.max(64, Math.min(170, text.length * 10.5 + 24));
  const y = KERB - 56;
  return (
    <g>
      <path d={`M${x - w / 2 + 14} ${KERB - 10}V${y + 8}M${x + w / 2 - 14} ${KERB - 10}V${y + 8}`} stroke={INK} strokeWidth={5} />
      <path d={`M${x - w / 2} ${y + 1}l${w}-2v25l-${w} 2z`} fill="#f6ecd8" stroke={INK} strokeWidth={2} strokeLinejoin="round" />
      <text x={x} y={y + 19} textAnchor="middle" style={HAND} fontSize={fit(text, w - 14, 21, 0.44).fontSize} fontWeight={700} fill={INK}>
        {text}
      </text>
    </g>
  );
}

/** A little public library: arched windows, a reading lamp, and whatever's on the go. */
export function library(x: number, o: { name: string; reading: string }): Drawn {
  const L = x + 20;
  const w = 340;
  const T = BASE - 224;
  const c = L + w / 2;
  const wins: Rect[] = [0, 1, 3, 4].map((i) => ({ x: L + 22 + i * 64, y: T + 62, w: 40, h: 96 }));
  const spines = ["#8a3b2b", "#d8a748", "#2f5a4e", "#33465b", "#d9799e", "#e6dcc6"];
  return {
    lights: wins,
    trees: [],
    tag: { x: c, y: T - 74 },
    door: c,
    node: (
      <g>
        {/* a roof you could read on */}
        <path d={`M${L - 12} ${T}L${c} ${T - 78}L${L + w + 12} ${T}Z`} fill="#6f7f6a" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
        <path d={`M${c - 46} ${T - 18}q23-12 46 2q23-14 46-2v-28q-23-12-46 2q-23-14-46-2zM${c} ${T - 44}v28`} fill="#fbf6ec" stroke={INK} strokeWidth={2.4} strokeLinejoin="round" />
        <rect x={L} y={T} width={w} height={BASE - T} fill="#b8694d" stroke={INK} strokeWidth={3} />
        <rect x={L} y={T} width={w} height={BASE - T} fill="url(#rv-brick)" />
        <rect x={L - 6} y={T} width={w + 12} height={34} fill={STONE} stroke={INK} strokeWidth={2.4} />
        <text x={c} y={T + 24} textAnchor="middle" style={DISPLAY} fontSize={fit(o.name, 260, 19, 0.95).fontSize} letterSpacing="0.22em" fontWeight={600} fill={INK}>
          {o.name.toUpperCase()}
        </text>
        {wins.map((r, i) => (
          <g key={i}>
            <path d={`M${r.x - 5} ${r.y + r.h}V${r.y + 14}a${r.w / 2 + 5} ${r.w / 2 + 5} 0 0 1 ${r.w + 10} 0V${r.y + r.h}z`} fill={STONE} stroke={INK} strokeWidth={2} />
            <path className={s.glassWarm} d={`M${r.x} ${r.y + r.h}V${r.y + 16}a${r.w / 2} ${r.w / 2} 0 0 1 ${r.w} 0V${r.y + r.h}z`} stroke={INK} strokeWidth={2} />
            {/* books on the sill */}
            {n(5).map((j) => (
              <rect key={j} x={r.x + 3 + j * 7} y={r.y + r.h - 22 - ((i + j) % 3) * 5} width={6.4} height={22 + ((i + j) % 3) * 5} fill={spines[(i * 2 + j) % spines.length]} stroke={INK} strokeWidth={1.3} />
            ))}
          </g>
        ))}
        <path d={`M${c - 30} ${BASE - 14}V${T + 84}a30 30 0 0 1 60 0V${BASE - 14}z`} fill="#2f5a4e" stroke={INK} strokeWidth={2.8} />
        <path d={`M${c} ${T + 56}V${BASE - 14}`} stroke={INK} strokeWidth={1.8} />
        <path d={`M${c - 8} ${BASE - 70}h.1M${c + 8} ${BASE - 70}h.1`} stroke="#d8a748" strokeWidth={6} strokeLinecap="round" />
        <rect x={c - 44} y={BASE - 14} width={88} height={14} fill="#d4c6a8" stroke={INK} strokeWidth={2} />
        {/* the book return, and today's board */}
        <rect x={L + w - 30} y={BASE - 62} width={26} height={62} fill="#33465b" stroke={INK} strokeWidth={2.2} />
        <path d={`M${L + w - 25} ${BASE - 48}h16`} stroke="#fbf6ec" strokeWidth={3.4} />
        {o.reading && (
          <g>
            <path d={`M${L + 4} ${BASE + 8}l7-62h62l7 62`} stroke={INK} strokeWidth={3.4} fill="none" />
            <rect x={L + 6} y={BASE - 58} width={74} height={46} fill="#2b2a2c" stroke={INK} strokeWidth={2.4} />
            <text x={L + 43} y={BASE - 41} textAnchor="middle" style={HAND} fontSize={14} fill="#f3db8c">
              now reading
            </text>
            <text x={L + 43} y={BASE - 23} textAnchor="middle" style={HAND} fontSize={fit(o.reading.slice(0, 22), 66, 17).fontSize} fontWeight={700} fill="#fbf6ec">
              {o.reading.length > 22 ? `${o.reading.slice(0, 21)}…` : o.reading}
            </text>
          </g>
        )}
      </g>
    ),
  };
}

/** Where the coach turns round: tall Georgian doors, a bridge with lamps, and a very thin spire. */
export function farCity(x: number, o: { name: string }): Drawn {
  const doors = ["#2d3e57", "#c23a2b", "#d8a748", "#2f5a4e"];
  const T = BASE - 252;
  const W = 78;
  const hx = (i: number) => x + 16 + i * W;
  const wins = n(4).flatMap((i) => n(3).flatMap((f) => [0, 1].map((c): Rect => ({ x: hx(i) + 12 + c * 32, y: T + 26 + f * 54, w: 21, h: 38 - f * 4 }))));
  const b = x + 356;
  return {
    lights: wins,
    trees: [],
    tag: { x: x + 300, y: T - 50 },
    door: x + 330,
    node: (
      <g>
        {/* the spire, far off and needle thin */}
        <path d={`M${x + 452} ${BASE - 30}L${x + 459} ${T - 170}L${x + 466} ${BASE - 30}z`} fill="#c9cdcb" stroke={INK} strokeWidth={1.8} strokeLinejoin="round" />
        {n(4).map((i) => (
          <g key={i}>
            <rect x={hx(i)} y={T} width={W} height={BASE - T} fill={["#a4513b", "#b8694d", "#9a4a36", "#b25f45"][i]} stroke={INK} strokeWidth={2.8} />
            <rect x={hx(i)} y={T} width={W} height={BASE - T} fill="url(#rv-brick)" />
            <path d={`M${hx(i) - 2} ${T}h${W + 4}`} stroke={INK} strokeWidth={5} />
            <path d={`M${hx(i) + 22} ${BASE}v-58a17 17 0 0 1 34 0v58z`} fill="#fbf6ec" stroke={INK} strokeWidth={2.2} />
            <rect x={hx(i) + 27} y={BASE - 56} width={24} height={56} fill={doors[i]} stroke={INK} strokeWidth={2} />
            <path d={`M${hx(i) + 26} ${BASE - 59}a13 13 0 0 1 26 0zM${hx(i) + 39} ${BASE - 72}v13M${hx(i) + 30} ${BASE - 68}l9 9 9-9`} className={s.glass} stroke={INK} strokeWidth={1.4} />
            <path d={`M${hx(i) + 39} ${BASE - 38}h.1`} stroke="#d8a748" strokeWidth={5} strokeLinecap="round" />
          </g>
        ))}
        {wins.map((r, i) => (
          <Sash key={i} r={r} panes={4} />
        ))}
        {/* the river and the little white iron bridge */}
        <path d={`M${b - 22} ${BASE}v-18h266v18z`} fill="#7fa3a0" stroke={INK} strokeWidth={2.2} />
        <path className={s.ripples} d={`M${b + 10} ${BASE - 8}q8-5 16 0t16 0M${b + 120} ${BASE - 10}q8-5 16 0t16 0M${b + 190} ${BASE - 6}q8-5 16 0`} stroke="#fbf6ec" strokeWidth={2} fill="none" strokeLinecap="round" />
        <path d={`M${b - 16} ${BASE - 16}q124-92 248 0l-10 4q-114-78-228 0z`} fill="#fbf6ec" stroke={INK} strokeWidth={2.6} strokeLinejoin="round" />
        <path d={`M${b - 16} ${BASE - 48}q124-92 248 0`} stroke={INK} strokeWidth={5.4} fill="none" />
        <path d={`M${b - 16} ${BASE - 48}q124-92 248 0`} stroke="#fbf6ec" strokeWidth={2.6} fill="none" />
        {n(13).map((i) => {
          const t = i / 12;
          const px = b - 16 + 248 * t;
          const py = BASE - 16 - 184 * t * (1 - t);
          return <path key={i} d={`M${px} ${py}v-32`} stroke={INK} strokeWidth={2} />;
        })}
        {[0.22, 0.5, 0.78].map((t) => {
          const px = b - 16 + 248 * t;
          const py = BASE - 48 - 184 * t * (1 - t);
          return (
            <g key={t}>
              <path d={`M${px - 22} ${py + 2}q0-34 22-34t22 34`} stroke={INK} strokeWidth={2.6} fill="none" />
              <path d={`M${px - 6} ${py - 32}h12l-2 13h-8z`} fill="#ffe7a8" stroke={INK} strokeWidth={1.8} />
            </g>
          );
        })}
        <g transform={`translate(${x + 330} ${BASE})`}>
          <path d="M0 4V-88" stroke={INK} strokeWidth={5} />
          <rect x={-58} y={-112} width={116} height={30} fill="#2f5a4e" stroke={INK} strokeWidth={2.4} />
          <text x={0} y={-91} textAnchor="middle" style={DISPLAY} fontSize={fit(o.name, 100, 20).fontSize} fontWeight={600} fill="#fbf6ec">
            {o.name}
          </text>
        </g>
      </g>
    ),
  };
}

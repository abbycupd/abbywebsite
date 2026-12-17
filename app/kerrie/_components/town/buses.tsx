import s from "./realville.module.css";
import { HAND, INK, KERB, ROAD_BOTTOM, ROAD_TOP, fit } from "./parts";
import type { Look } from "./people";

/*
 * Two buses: a pink double-decker that goes round town and a blue coach that
 * goes to the coast. Numbers and names come from the private lexicon. Drawn
 * around their centre, wheels on y = 0, facing left or right (redrawn rather
 * than mirrored, so the writing stays the right way round).
 */

export interface Livery {
  number: string;
  name: string;
}

const len = 250;

/** A drawn passenger, cropped to the window. */
function BusHead({ sheet, x, y }: { sheet: string; x: number; y: number }) {
  return (
    <svg x={x - 15} y={y - 29} width={30} height={29} viewBox="50 8 76 73" overflow="hidden">
      <image href={sheet} width={1056} height={936} preserveAspectRatio="none" />
    </svg>
  );
}

export function BusArt({ kind, dir, blind, livery, riders }: { kind: "town" | "coach"; dir: 1 | -1; blind: string; livery: Livery; riders: Look[] }) {
  // Everything is measured from the front bumper, then flipped for direction.
  const at = (from: number, w: number) => (dir === -1 ? -len / 2 + from : len / 2 - from - w);
  const near = dir === -1; // our side of the bus has the doors
  const decker = kind === "town";
  const body = decker ? "#d9799e" : "#2f5d8a";
  const trim = decker ? "#f6ecd8" : "#f3e6c8";
  const top = decker ? -158 : -112;
  const text = `${livery.number} ${blind}`;
  const rows = decker ? [-146, -78] : [-100];
  return (
    <g>
      <ellipse cx={0} cy={15} rx={len / 2 + 6} ry={6} fill="rgba(30,25,25,.25)" />
      <rect x={-len / 2} y={top} width={len} height={-top + 6} rx={13} fill={body} stroke={INK} strokeWidth={3} />
      {decker ? (
        <path d={`M${-len / 2 + 2} -96H${len / 2 - 2}v10H${-len / 2 + 2}z`} fill={trim} stroke={INK} strokeWidth={1.8} />
      ) : (
        <path d={`M${-len / 2 + 2} -24H${len / 2 - 2}v11H${-len / 2 + 2}z`} fill={trim} stroke={INK} strokeWidth={1.6} />
      )}
      {/* windows */}
      {rows.map((y, r) =>
        Array.from({ length: 6 }, (_, i) => {
          if (near && r === rows.length - 1 && i === 0) return null; // the door goes here
          const low = r === rows.length - 1;
          return <rect key={`${r}-${i}`} className={s.busGlass} x={at(10 + i * 39, 34)} y={y} width={34} height={low ? (decker ? 34 : 38) : 40} rx={4} stroke={INK} strokeWidth={2} />;
        }),
      )}
      {/* whoever's on board, looking out */}
      <g className={s.riders}>
        {riders.map((o, i) => {
          const cx = at(62 + i * 39, 0);
          const cy = rows[rows.length - 1] + (decker ? 22 : 24);
          if (o.sheet) return <BusHead key={i} sheet={o.sheet} x={cx} y={cy + 12} />;
          return (
            <g key={i}>
              <path d={`M${cx - 12} ${cy + 12}v-12a12 13 0 0 1 24 0v12z`} fill={o.hairColour} stroke={INK} strokeWidth={1.8} />
              <path d={`M${cx - 8} ${cy + 12}v-11q8 4 16-2v13z`} fill={o.skin} stroke={INK} strokeWidth={1.4} />
              <path d={`M${cx - 3} ${cy + 4}h.1M${cx + 4} ${cy + 4}h.1`} stroke={INK} strokeWidth={3} strokeLinecap="round" />
            </g>
          );
        })}
      </g>
      {/* the blind */}
      <g transform={`translate(${at(8, 120)} ${decker ? -178 : -132})`}>
        <path d="M4 20v-14q0-4 4-4h104q4 0 4 4v14z" fill="#2b2a2c" stroke={INK} strokeWidth={2.2} />
        <text x={60} y={16.5} textAnchor="middle" style={HAND} fontSize={fit(text, 102, 17, 0.44).fontSize} fontWeight={700} fill="#f3db8c">
          {text}
        </text>
      </g>
      <text x={at(120, 0)} y={decker ? -20 : -33} textAnchor="middle" style={HAND} fontSize={fit(livery.name, 110, decker ? 26 : 24, 0.46).fontSize} fontWeight={700} fill={trim}>
        {livery.name}
      </text>
      {/* number on a disc at the back */}
      {decker && (
        <g>
          <circle cx={at(len - 26, 0)} cy={-26} r={14} fill={trim} stroke={INK} strokeWidth={2} />
          <text x={at(len - 26, 0)} y={-20} textAnchor="middle" style={HAND} fontSize={fit(livery.number, 22, 20, 0.5).fontSize} fontWeight={700} fill={INK}>
            {livery.number}
          </text>
        </g>
      )}
      {near && (
        <g>
          <rect x={at(8, 36)} y={decker ? -80 : -100} width={36} height={decker ? 80 : 100} rx={3} fill="#2b2a2c" stroke={INK} strokeWidth={2} />
          <g className={s.busDoorA}>
            <rect className={s.busGlass} x={at(10, 15)} y={decker ? -76 : -96} width={15} height={decker ? 70 : 90} stroke={INK} strokeWidth={1.6} />
          </g>
          <g className={s.busDoorB}>
            <rect className={s.busGlass} x={at(27, 15)} y={decker ? -76 : -96} width={15} height={decker ? 70 : 90} stroke={INK} strokeWidth={1.6} />
          </g>
        </g>
      )}
      {[66, len - 48].map((f) => {
        const cx = at(f, 0);
        return (
          <g key={f} className={s.wheel} style={{ transformOrigin: `${cx}px 0px`, animationDirection: dir === 1 ? "reverse" : "normal" }}>
            <circle cx={cx} cy={0} r={16} fill="#2e2a28" stroke={INK} strokeWidth={2.6} />
            <circle cx={cx} cy={0} r={7} fill="#b7ad9b" stroke={INK} strokeWidth={1.6} />
            <path d={`M${cx - 7} 0h14`} stroke={INK} strokeWidth={1.4} />
          </g>
        );
      })}
      <circle cx={at(4, 0)} cy={-14} r={4} fill="#f3db8c" stroke={INK} strokeWidth={1.4} />
      <circle cx={at(len - 4, 0)} cy={-14} r={3.4} fill="#c4553f" stroke={INK} strokeWidth={1.4} />
    </g>
  );
}

/** A stop flag: the routes that call here, and where "here" is. */
export function StopPole({ x, base, name, routes }: { x: number; base: number; name: string; routes: { id: "town" | "coach"; number: string }[] }) {
  const top = base - 132;
  return (
    <g>
      <ellipse cx={x} cy={base} rx={10} ry={3} fill="rgba(59,43,34,.25)" />
      <path d={`M${x} ${base}V${top}`} stroke={INK} strokeWidth={7} strokeLinecap="round" />
      <path d={`M${x} ${base - 2}V${top}`} stroke="#5d6a62" strokeWidth={3.4} strokeLinecap="round" />
      <rect x={x - 4} y={top - 4} width={72} height={20} fill="#fbf6ec" stroke={INK} strokeWidth={2} />
      <text x={x + 32} y={top + 11} textAnchor="middle" style={HAND} fontSize={fit(name, 66, 15, 0.46).fontSize} fontWeight={700} fill={INK}>
        {name}
      </text>
      {routes.map((r, i) => (
        <g key={r.id}>
          <rect x={x - 4 + i * 36} y={top + 16} width={36} height={22} fill={r.id === "town" ? "#d9799e" : "#2f5d8a"} stroke={INK} strokeWidth={2} />
          <text x={x + 14 + i * 36} y={top + 33} textAnchor="middle" style={HAND} fontSize={fit(r.number, 30, 18, 0.5).fontSize} fontWeight={700} fill="#fbf6ec">
            {r.number}
          </text>
        </g>
      ))}
      <rect x={x - 10} y={base - 74} width={20} height={28} fill="#fbf6ec" stroke={INK} strokeWidth={1.8} />
      <path d={`M${x - 6} ${base - 68}h12M${x - 6} ${base - 63}h9M${x - 6} ${base - 58}h12M${x - 6} ${base - 53}h7`} stroke={INK} strokeWidth={1.1} />
    </g>
  );
}

/** Stripes on the road and a flashing orange globe at each side. */
export function Zebra({ x }: { x: number }) {
  return (
    <g>
      {Array.from({ length: 6 }, (_, i) => (
        <rect key={i} x={x - 44} y={ROAD_TOP + 4 + i * 14.4} width={88} height={8} fill="#efe3c9" />
      ))}
      {[
        [x - 56, KERB + 2],
        [x + 56, ROAD_BOTTOM + 22],
      ].map(([bx, by]) => (
        <g key={bx}>
          {[0, 1, 2, 3, 4].map((i) => (
            <rect key={i} x={bx - 3} y={by - 18 - i * 18} width={6} height={18} fill={i % 2 ? "#2b2a2c" : "#fbf6ec"} stroke={INK} strokeWidth={1.4} />
          ))}
          <circle className={s.belisha} cx={bx} cy={by - 99} r={9} fill="#e9a03c" stroke={INK} strokeWidth={2} />
        </g>
      ))}
    </g>
  );
}

export function Bench({ x }: { x: number }) {
  const y = ROAD_BOTTOM + 24;
  return (
    <g>
      <ellipse cx={x} cy={y + 2} rx={66} ry={5} fill="rgba(59,43,34,.16)" />
      <path d={`M${x - 50} ${y}v-46M${x + 50} ${y}v-46`} stroke={INK} strokeWidth={5} strokeLinecap="round" />
      {[-48, -37].map((dy) => (
        <rect key={dy} x={x - 62} y={y + dy} width={124} height={8} fill="#8a5a3b" stroke={INK} strokeWidth={1.8} />
      ))}
      <rect x={x - 64} y={y - 24} width={128} height={8} fill="#a06a45" stroke={INK} strokeWidth={2} />
      <path d={`M${x - 54} ${y - 16}v18M${x + 54} ${y - 16}v18`} stroke={INK} strokeWidth={4.4} strokeLinecap="round" />
    </g>
  );
}

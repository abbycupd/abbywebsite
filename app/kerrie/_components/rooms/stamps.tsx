import r from "./rooms.module.css";
import { hashString, formatDay } from "../../_lib/util";

export interface StampSpec { id: string; title: string; sub: string; date: string }

const INKS = ["#8a3b4a", "#33465b", "#3f6a4f", "#7a4a1f", "#4d4a86"];

/** One rubber stamp: shape, ink and angle come from its id, so it never changes. */
export function Stamp({ s }: { s: StampSpec }) {
  const h = hashString(s.id);
  const ink = INKS[h % INKS.length];
  const shape = (h >> 5) % 4;
  const turn = ((h >> 8) % 23) - 11;
  const size = (t: string, max: number, room: number) => Math.min(max, room / Math.max(1, t.length * 0.5));
  return (
    <svg viewBox="0 0 160 130" role="img" aria-label={[s.title, s.sub, s.date && formatDay(s.date)].filter(Boolean).join(", ")}>
      <g transform={`rotate(${turn} 80 65)`} stroke={ink} fill="none" strokeWidth={3} opacity={0.86}>
        {shape === 0 && <><rect x={12} y={22} width={136} height={86} rx={6} /><rect x={18} y={28} width={124} height={74} rx={3} strokeWidth={1.5} /></>}
        {shape === 1 && <><ellipse cx={80} cy={65} rx={70} ry={50} /><ellipse cx={80} cy={65} rx={63} ry={43} strokeWidth={1.5} strokeDasharray="2 5" /></>}
        {shape === 2 && <path d="M80 8l68 34v46l-68 34-68-34V42z" />}
        {shape === 3 && <><path d="M12 26h136l-12 39 12 39H12l12-39z" /><path d="M24 34h112" strokeWidth={1.5} strokeDasharray="6 4" /></>}
        <g fill={ink} stroke="none" textAnchor="middle">
          <text x={80} y={62} style={{ fontFamily: "var(--k-font-display), Georgia, serif", fontSize: size(s.title, 22, 108), fontWeight: 700 }}>{s.title}</text>
          <text x={80} y={80} style={{ fontFamily: "var(--k-font-hand), cursive", fontSize: size(s.sub, 18, 96) }}>{s.sub}</text>
          <text x={80} y={96} style={{ fontFamily: "var(--k-font-hand), cursive", fontSize: 16 }}>{s.date ? formatDay(s.date) : ""}</text>
        </g>
      </g>
    </svg>
  );
}

/** The passport, open, with a fresh page whenever the last one fills. */
export function Passport({ title, stamps, none }: { title: string; stamps: StampSpec[]; none: string }) {
  return (
    <div className={r.passport}>
      <p className={r.passportTop}>
        {title} <span>{stamps.length ? `${stamps.length} ${stamps.length === 1 ? "stamp" : "stamps"}` : ""}</span>
      </p>
      {stamps.length ? (
        <ul>
          {stamps.map((s) => (
            <li key={s.id}>
              <Stamp s={s} />
            </li>
          ))}
        </ul>
      ) : (
        <p className={r.none}>{none}</p>
      )}
    </div>
  );
}

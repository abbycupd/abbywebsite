import type { PlaceKind } from "../../_lib/types";

const INK = "#3b2b22";
const common = { stroke: INK, strokeWidth: 2.4, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };

/** Tiny hand-drawn map symbols, one per kind of place (64×64). */
export function PlaceIcon({ kind, size = 64 }: { kind: PlaceKind; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <ellipse cx={32} cy={58} rx={20} ry={4} fill="rgba(59,43,34,.18)" />
      {ICONS[kind] ?? ICONS.other}
    </svg>
  );
}

const ICONS: Record<PlaceKind, JSX.Element> = {
  cafe: (
    <g {...common}>
      <path d="M12 56V28h40v28z" fill="#b8684c" />
      <path d="M8 30l4-10h40l4 10" fill="#d8a748" />
      <path d="M8 30q4 5 8 0 4 5 8 0 4 5 8 0 4 5 8 0 4 5 8 0 4 5 8 0" fill="#f6ecd8" />
      <path d="M18 56V40h12v16M36 38h12v10H36z" fill="#f3dfb2" />
      <path d="M26 12h10v6a5 5 0 0 1-10 0zM36 13c3 0 3 4 0 4" fill="#fbf6ec" strokeWidth={1.8} />
      <path d="M29 9c-1-2 1-3 0-5M33 9c-1-2 1-3 0-5" strokeWidth={1.4} fill="none" />
    </g>
  ),
  city: (
    <g {...common}>
      <path d="M8 56V30h14v26zM22 56V18h16v38zM38 56V34h18v22z" fill="#c9a27c" />
      <path d="M24 18c0-8 12-8 12 0" fill="#d8a748" />
      <path d="M12 36h6M12 44h6M26 26h8M26 34h8M26 42h8M42 40h10M42 48h10" strokeWidth={1.8} />
    </g>
  ),
  park: (
    <g {...common}>
      <path d="M22 56V40M44 56V36" strokeWidth={3} />
      <circle cx={22} cy={30} r={12} fill="#8fa071" />
      <circle cx={44} cy={26} r={14} fill="#a6b36f" />
      <path d="M14 50h20M16 50v6M32 50v6" strokeWidth={2.2} />
      <path d="M17 30q4 3 8 0M38 26q5 3 10 0" stroke="#5d7859" fill="none" strokeWidth={1.8} />
    </g>
  ),
  coast: (
    <g {...common}>
      <path d="M4 52c6-4 10 4 16 0s10 4 16 0 10 4 16 0 8 2 8 2v8H4z" fill="#a9c1c8" />
      <path d="M24 52l3-34h10l3 34z" fill="#fbf6ec" />
      <path d="M25.5 40h13M26.4 30h11.2" stroke="#c4553f" strokeWidth={5} />
      <path d="M24 52l3-34h10l3 34z" fill="none" />
      <path d="M26 18h12v-6H26z" fill="#f3d27a" />
      <path d="M24 12l8-6 8 6z" fill="#c4553f" />
      <path d="M42 12l10-3M42 16l10 2" stroke="#d8a748" strokeWidth={2} />
    </g>
  ),
  landmark: (
    <g {...common}>
      <path d="M8 56c4-14 14-22 24-22s20 8 24 22z" fill="#a8b07f" />
      <path d="M32 34V8" strokeWidth={2.6} />
      <path d="M32 9c6-3 10 3 18 0v12c-8 3-12-3-18 0z" fill="#c4553f" />
      <path d="M20 46l4-4 4 4M38 50l3-3 3 3" fill="none" strokeWidth={1.6} />
    </g>
  ),
  food: (
    <g {...common}>
      <path d="M8 40h48c0 10-10 16-24 16S8 50 8 40z" fill="#f6ecd8" />
      <path d="M14 40c2-10 10-16 18-16s16 6 18 16" fill="#e0b062" />
      <path d="M22 38c1-6 4-9 6-10M32 36v-8M42 38c-1-6-4-9-6-10" fill="none" strokeWidth={1.8} />
      <path d="M26 18c-2-3 2-5 0-8M34 18c-2-3 2-5 0-8" fill="none" strokeWidth={1.6} />
    </g>
  ),
  home: (
    <g {...common}>
      <path d="M12 56V30l20-16 20 16v26z" fill="#e3d2b5" />
      <path d="M8 32L32 12l24 20" fill="none" strokeWidth={3} />
      <path d="M26 56V42h12v14" fill="#6b2e2a" />
      <path d="M40 16v-6h6v11" fill="#b8684c" />
      <path d="M32 36c-4-3-6-5-4-7 1.5-1.5 3.5-1 4 1 .5-2 2.5-2.5 4-1 2 2 0 4-4 7z" fill="#c4553f" strokeWidth={1.4} />
    </g>
  ),
  other: (
    <g {...common}>
      <path d="M32 58c-10-12-18-20-18-30a18 18 0 0 1 36 0c0 10-8 18-18 30z" fill="#d48a78" />
      <path d="M32 18l3 6 6 1-4.5 4 1 6-5.5-3-5.5 3 1-6-4.5-4 6-1z" fill="#f3db8c" strokeWidth={1.6} />
    </g>
  ),
};

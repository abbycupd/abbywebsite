const INK = "#3b2b22";
const S = { stroke: INK, strokeWidth: 2.6, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };

const CHIPS: [number, number, number, number][] = [
  [92, 70, 17, 12], [158, 62, 15, -20], [205, 104, 18, 30], [128, 116, 20, -8], [72, 130, 15, 24], [176, 158, 19, -30],
  [112, 178, 16, 10], [218, 168, 14, 0], [156, 214, 16, 18], [84, 208, 12, -14], [60, 92, 9, 0], [136, 34, 11, 8],
];
const BITES = ["M262 64q-22 2-24 22t16 24q-8 18 8 28l34 4V58z", "M38 196q14 6 12 22t14 16q0 16 14 20l-30 30-36-40z", "M120 14q6 16 22 14t20-14l8-30h-60z"];

/** The cookie. It gets slightly eaten as the taps go up; somebody has to check them. */
export function BigCookie({ bites = 0 }: { bites?: number }) {
  return (
    <svg viewBox="0 0 280 280" width="100%" aria-hidden="true">
      <defs>
        <mask id="cw-bites">
          <path d="M0 0h280v280H0z" fill="#fff" />
          {BITES.slice(0, bites).map((d) => (
            <path key={d} d={d} fill="#000" />
          ))}
        </mask>
        <clipPath id="cw-edge">
          <path d="M141 12c34-3 60 9 82 29s41 48 44 80-8 66-29 93-58 49-95 50-72-12-96-38-37-61-35-96 15-64 41-88 55-27 88-30z" stroke="none" />
        </clipPath>
      </defs>
      <g mask="url(#cw-bites)">
        <path d="M141 12c34-3 60 9 82 29s41 48 44 80-8 66-29 93-58 49-95 50-72-12-96-38-37-61-35-96 15-64 41-88 55-27 88-30z" fill="#a9713a" stroke={INK} strokeWidth={6} />
        <path d="M139 20c32-2 56 8 77 27s37 44 40 74-8 60-27 85-54 44-87 45-66-12-87-36-34-55-32-88 14-58 38-80 48-25 78-27z" fill="#d9a15c" />
        <path d="M60 78c18-26 42-42 76-45 22-2 42 4 58 14-42-10-92 6-114 38-12 18-18 40-18 58-12-20-14-46-2-65z" fill="#e9bd7d" />
        <path d="M98 96q14 8 10 20M188 92q-10 12-2 22M146 150q16-4 22 8M98 156q8 12 22 8M190 200q10-10 22-6M122 60q10-8 20-4" stroke="#a9713a" strokeWidth={4} fill="none" strokeLinecap="round" />
        {CHIPS.map(([x, y, r, t], i) => (
          <g key={i} transform={`translate(${x} ${y}) rotate(${t})`}>
            <path d={`M${-r} ${r * 0.5}Q${-r * 0.8} ${-r} 0 ${-r * 0.9}T${r} ${r * 0.4}Q${r * 0.4} ${r} ${-r * 0.2} ${r * 0.86}T${-r} ${r * 0.5}z`} fill="#4a2c20" stroke={INK} strokeWidth={2.4} />
            <path d={`M${-r * 0.5} ${-r * 0.2}Q${-r * 0.2} ${-r * 0.6} ${r * 0.2} ${-r * 0.55}`} stroke="#96684c" strokeWidth={3} fill="none" strokeLinecap="round" />
          </g>
        ))}
        {[[112, 138], [180, 120], [146, 92], [90, 184], [196, 186], [66, 158], [172, 34]].map(([x, y]) => (
          <path key={x} d={`M${x} ${y}l5-3 4 4-5 4z`} fill="#fffdf7" stroke={INK} strokeWidth={1.2} />
        ))}
      </g>
      <g clipPath="url(#cw-edge)">
      {BITES.slice(0, bites).map((d, i) => (
        <path key={d} d={["M262 64q-22 2-24 22t16 24q-8 18 8 28", "M38 196q14 6 12 22t14 16q0 16 14 20", "M120 14q6 16 22 14t20-14"][i]} fill="none" stroke={INK} strokeWidth={5} strokeLinecap="round" />
      ))}
      </g>
    </svg>
  );
}

/** Small drawings of everything in the kitchen. */
export function KitArt({ id }: { id: string }) {
  return (
    <svg viewBox="0 0 64 64" width={58} height={58} aria-hidden="true" {...S}>
      {id === "spoon" && (
        <g fill="#c99a5f">
          <path d="M29 26l6 2-9 32-6-2z" />
          <ellipse cx={37} cy={15} rx={9} ry={13} transform="rotate(16 37 15)" />
          <path d="M34 10q4-3 7 1" fill="none" stroke="#f1d6ab" />
        </g>
      )}
      {id === "mixer" && (
        <g>
          <path d="M10 56h44v-6H36V28h-8v22H10z" fill="#d9799e" transform="translate(6)" />
          <path d="M8 14q0-6 8-6h30q10 0 10 10t-10 10H16q-8 0-8-6z" fill="#e58fb0" />
          <path d="M17 28v8M13 36h8" fill="none" />
          <path d="M6 36h24q0 14-12 14T6 36z" fill="#e8dcc5" />
        </g>
      )}
      {id === "oven" && (
        <g>
          <path d="M8 10h48v48H8z" fill="#7fa3a0" />
          <path d="M14 26h36v24H14z" fill="#2b2a2c" />
          <path d="M18 44h28" stroke="#e8a154" strokeWidth={4} />
          <path d="M22 41q3-5 6 0zM34 41q3-5 6 0z" fill="#d9a15c" />
          <path d="M16 18h.1M24 18h.1M48 18h.1" strokeWidth={6} />
        </g>
      )}
      {id === "trolley" && (
        <g>
          <path d="M14 6v46M50 6v46" fill="none" />
          {[14, 28, 42].map((y) => (
            <g key={y}>
              <path d={`M18 ${y}q4-7 8 0zM28 ${y}q4-7 8 0zM38 ${y}q4-7 8 0z`} fill="#d9a15c" />
              <path d={`M12 ${y}h40v4H12z`} fill="#b7ad9b" />
            </g>
          ))}
          <circle cx={17} cy={56} r={4} fill="#c4553f" />
          <circle cx={47} cy={56} r={4} fill="#c4553f" />
        </g>
      )}
      {id === "barge" && (
        <g>
          <path d="M14 30q2-12 10-10t8 10zM28 30q2-14 11-12t8 12z" fill="#f6ecd8" />
          <path d="M46 30V14h8v16z" fill="#c4553f" />
          <path d="M4 30h56l-8 18H12z" fill="#33465b" />
          <path d="M3 54q7-6 14 0t14 0 14 0 15 0" fill="none" stroke="#7fa3a0" strokeWidth={4} />
        </g>
      )}
      {id === "night" && (
        <g>
          <path d="M8 8h48v48H8z" fill="#33465b" />
          <path d="M42 14a9 9 0 1 0 8 13 8 8 0 0 1-8-13z" fill="#f3db8c" />
          <path d="M18 56V42q0-9 8-9t8 9v14z" fill="#1f2a38" />
          <path d="M17 34q-3-9 4-9 5-5 10 0 7 0 4 9z" fill="#fbf6ec" />
          <path d="M16 16h.1M26 13h.1M20 24h.1" stroke="#f3db8c" strokeWidth={3.4} />
        </g>
      )}
      {id === "hoover" && (
        <g>
          <path d="M26 46q-2-22 12-32l12 4" fill="none" strokeWidth={7} />
          <path d="M26 46q-2-22 12-32l12 4" fill="none" stroke="#b7ad9b" strokeWidth={3} />
          <path d="M4 56q2-16 16-16t16 16z" fill="#5d7859" />
          <circle cx={20} cy={50} r={3} fill="#f3db8c" />
          <path d="M44 56h.1M51 54h.1M57 57h.1" stroke="#a9713a" strokeWidth={5} />
        </g>
      )}
      {id === "weather" && (
        <g>
          <path d="M16 36q-12 0-10-10t12-8q4-12 16-10t14 13q12 0 10 9t-12 6z" fill="#fbf6ec" />
          <path d="M17 46l-3 8M31 44l-3 8M45 46l-3 8" stroke="#4a2c20" strokeWidth={4} />
          <circle cx={24} cy={59} r={3} fill="#d9a15c" />
          <circle cx={50} cy={57} r={3} fill="#d9a15c" />
        </g>
      )}
    </svg>
  );
}

export function Timer({ ringing = false }: { ringing?: boolean }) {
  return (
    <svg viewBox="0 0 64 64" width={52} height={52} aria-hidden="true" {...S}>
      <path d="M12 54q-4-6 2-8h36q6 2 2 8z" fill="#8a3b2b" />
      <path d="M12 46q-2-32 20-34 22 2 20 34z" fill="#c4553f" />
      <circle cx={32} cy={34} r={11} fill="#fbf6ec" />
      <path d={ringing ? "M32 34v-8" : "M32 34l6-5"} fill="none" />
      <path d="M28 12q0-6 4-6t4 6" fill="#5d7859" />
      {ringing && <path d="M8 18l-5-5M56 18l5-5M5 30H0M59 30h5" fill="none" />}
    </svg>
  );
}

export function Rosette({ won }: { won: boolean }) {
  return (
    <svg viewBox="0 0 48 60" width={40} height={50} aria-hidden="true" stroke={INK} strokeWidth={2.4} strokeLinejoin="round">
      <path d="M16 34l-6 22 9-4 5 6V36zM32 34l6 22-9-4-5 6V36z" fill={won ? "#33465b" : "none"} />
      <path d="M24 3l6 4 7-1 2 7 6 4-3 7 2 7-7 3-4 6-7-2-7 2-4-6-7-3 2-7-3-7 6-4 2-7 7 1z" fill={won ? "#d8a748" : "none"} strokeDasharray={won ? undefined : "4 4"} />
      {won && <circle cx={24} cy={21} r={9} fill="#fbf6ec" />}
    </svg>
  );
}

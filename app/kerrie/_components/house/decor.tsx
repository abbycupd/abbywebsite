import type { ReactNode } from "react";
import { INK, line, range } from "../rooms/room";
import { darken } from "../town/buildings";

/*
 * Things to put in a room. Each spot has a few to pick from and a colour;
 * what was chosen is one small shared record, so either of us can redecorate.
 */
export interface Choice { id: string; name: string }
export interface SpotSpec { id: string; name: string; items: Choice[]; first: string; colour: string }
export const COLOURS = ["#e8c9a8", "#c98f86", "#93a98a", "#6f8ea6", "#d8a748", "#a9553f", "#2f5a4e", "#33465b", "#8a5a7a", "#fbf6ec"];

export const SPOTS: SpotSpec[] = [
  { id: "wall", name: "the walls", first: "stripes", colour: "#e8c9a8", items: [{ id: "plain", name: "plain" }, { id: "stripes", name: "stripes" }, { id: "flowers", name: "wee flowers" }, { id: "panels", name: "panelling" }] },
  { id: "window", name: "the curtains", first: "curtains", colour: "#a9553f", items: [{ id: "curtains", name: "curtains" }, { id: "blind", name: "a blind" }, { id: "bare", name: "nothing" }] },
  { id: "picture", name: "over the sofa", first: "hills", colour: "#6f8ea6", items: [{ id: "hills", name: "hills" }, { id: "dog", name: "a noble dog" }, { id: "shapes", name: "modern art" }, { id: "three", name: "three small ones" }, { id: "none", name: "bare wall" }] },
  { id: "sofa", name: "somewhere to sit", first: "sofa", colour: "#2f5a4e", items: [{ id: "sofa", name: "big sofa" }, { id: "chairs", name: "two armchairs" }, { id: "bench", name: "window seat" }] },
  { id: "rug", name: "the rug", first: "round", colour: "#d8a748", items: [{ id: "round", name: "round" }, { id: "long", name: "long, with a fringe" }, { id: "check", name: "checks" }, { id: "none", name: "floorboards" }] },
  { id: "lamp", name: "the light", first: "standard", colour: "#d8a748", items: [{ id: "standard", name: "standard lamp" }, { id: "globe", name: "paper globe" }, { id: "fairy", name: "fairy lights" }] },
  { id: "plant", name: "the plant", first: "cheese", colour: "#5d7859", items: [{ id: "cheese", name: "cheese plant" }, { id: "cactus", name: "cactus" }, { id: "fern", name: "fern" }, { id: "none", name: "it died" }] },
  { id: "shelf", name: "the shelves", first: "books", colour: "#9c6f47", items: [{ id: "books", name: "books" }, { id: "records", name: "records" }, { id: "pots", name: "pots and things" }] },
];

const VB = { w: 1100, floor: 340 };

export const DRAW: Record<string, (item: string, c: string) => ReactNode> = {
  wall: (item, c) => (
    <g>
      <rect width={VB.w} height={VB.floor} fill={c} />
      {item === "stripes" && range(23).map((i) => <rect key={i} x={i * 48 + 8} width={17} height={VB.floor} fill="rgba(251,246,236,.42)" />)}
      {item === "flowers" &&
        range(66).map((i) => {
          const x = (i % 11) * 102 + (Math.floor(i / 11) % 2) * 50 + 26;
          const y = Math.floor(i / 11) * 58 + 24;
          return (
            <g key={i} transform={`translate(${x} ${y})`} strokeLinecap="round">
              <path d="M0 6v11M0 14l6-4" stroke="#5d7859" strokeWidth={2.4} />
              <path d="M-5 0h.1M5 0h.1M0 -5h.1M0 5h.1" stroke="#fbf6ec" strokeWidth={7} />
              <path d="M0 0h.1" stroke="#d8a748" strokeWidth={5} />
            </g>
          );
        })}
      {item === "panels" && (
        <g stroke="rgba(59,43,34,.35)" strokeWidth={2.6} fill="none">
          <rect y={200} width={VB.w} height={140} fill="rgba(251,246,236,.55)" />
          {range(12).map((i) => <path key={i} d={`M${14 + i * 92} 218h66v102h-66z`} />)}
        </g>
      )}
      <path d={`M0 ${VB.floor - 12}h${VB.w}v12H0z`} fill="#f6eddc" {...line} strokeWidth={2.2} />
    </g>
  ),
  window: (item, c) => (
    <g {...line}>
      <path d="M84 60h170v172H84z" fill="#bcd3d6" />
      <path d="M84 200c30-30 60-22 84-8s50 4 86-12v52H84z" fill="#8aa08f" strokeWidth={2} />
      <path d="M169 60v172M84 140h170" stroke="#fbf6ec" strokeWidth={7} />
      <path d="M84 60h170v172H84z" fill="none" stroke="#fbf6ec" strokeWidth={9} />
      <path d="M78 54h182v184H78zM70 238h198v10H70z" fill="none" />
      {item === "curtains" && (
        <>
          <path d="M60 44h60c4 70-4 130-28 206H56c10-70 8-140 4-206zM278 44h-60c-4 70 4 130 28 206h36c-10-70-8-140-4-206z" fill={c} />
          <path d="M80 46c4 70-2 130-10 200M100 46c2 60-4 120-16 190M258 46c-4 70 2 130 10 200M238 46c-2 60 4 120 16 190" stroke="rgba(59,43,34,.35)" fill="none" />
          <path d="M44 42h250" strokeWidth={7} />
          <path d="M44 42h250" stroke="#d8a748" strokeWidth={3} />
        </>
      )}
      {item === "blind" && (
        <>
          <path d="M80 52h178v74H80z" fill={c} />
          {range(3).map((i) => <path key={i} d={`M80 ${70 + i * 19}h178`} stroke="rgba(59,43,34,.35)" strokeWidth={2} />)}
          <path d="M169 126v22" />
          <circle cx={169} cy={152} r={5} fill="#fbf6ec" />
        </>
      )}
    </g>
  ),
  picture: (item, c) => (
    <g {...line}>
      {item === "hills" && <><path d="M470 62h172v112H470z" fill="#fbf6ec" /><path d="M482 74h148v88H482z" fill="#cddbdc" strokeWidth={2} /><path d="M482 162v-30l40-34 28 24 30-30 50 44v26z" fill={c} strokeWidth={2} /></>}
      {item === "dog" && <><ellipse cx={556} cy={118} rx={64} ry={70} fill="#d8a748" /><ellipse cx={556} cy={118} rx={50} ry={56} fill={c} /><path d="M524 172c0-30 10-36 14-46-4-34 40-34 38 0 4 10 14 16 14 46z" fill="#e8c08a" /><path d="M540 98l-10 26 10 2M574 98l10 26-10 2" fill="#b07a48" /><path d="M550 114h.1M566 114h.1" strokeWidth={6} /><path d="M553 126h10l-5 5z" fill={INK} /></>}
      {item === "shapes" && <><path d="M490 50h130v136H490z" fill="#fbf6ec" /><path d="M504 64h52v70h-52z" fill={c} strokeWidth={2} /><circle cx={584} cy={96} r={22} fill="#c4553f" strokeWidth={2} /><path d="M520 172l30-30 46 30z" fill="#d8a748" strokeWidth={2} /></>}
      {item === "three" && range(3).map((i) => <g key={i} transform={`translate(${452 + i * 72} ${84 + (i % 2) * 14})`}><path d="M0 0h58v70H0z" fill="#fbf6ec" /><path d="M8 8h42v54H8z" fill={[c, "#f3db8c", "#c98f86"][i]} strokeWidth={2} /><path d={["M14 50q16-26 30 0", "M29 20v30M18 34h22", "M16 44l12-20 14 20z"][i]} fill="none" /></g>)}
      {item === "none" && <path d="M556 92v12" strokeWidth={4} />}
    </g>
  ),
  shelf: (item, c) => (
    <g {...line}>
      <path d="M812 70h198v14H812zM812 154h198v14H812z" fill={c} />
      {[70, 154].map((y, j) => (
        <g key={y}>
          {item === "books" && range(11).map((i) => <path key={i} d={`M${822 + i * 16} ${y}v-${38 + ((i * 7 + j * 11) % 22)}h14v${38 + ((i * 7 + j * 11) % 22)}z`} fill={["#a9553f", "#33465b", "#f3db8c", "#5d7859", "#c98f86"][(i + j * 2) % 5]} strokeWidth={2} />)}
          {item === "records" && range(3).map((i) => <g key={i} transform={`translate(${824 + i * 60} ${y - 52})`}><circle cx={40} cy={26} r={20} fill="#2b2522" strokeWidth={2} /><path d="M0 0h48v52H0z" fill={["#d8a748", "#6f8ea6", "#c4553f"][(i + j) % 3]} /><circle cx={24} cy={26} r={11} fill="#fbf6ec" strokeWidth={2} /></g>)}
          {item === "pots" && <><path d={`M830 ${y}c-10-30 34-30 26 0zM880 ${y}v-40h24v40zM930 ${y}c-4-18 34-18 30 0zM974 ${y}v-28h22v28z`} fill={j ? "#e8a98f" : "#a9c1c8"} /><path d={`M892 ${y - 40}c-6-14 4-16 0-26M892 ${y - 40}c8-12 2-16 10-22`} fill="none" stroke="#5d7859" strokeWidth={4} /></>}
        </g>
      ))}
    </g>
  ),
  lamp: (item, c) => (
    <g {...line}>
      {item === "standard" && <><path d="M766 372V150M742 374h48" strokeWidth={6} /><path d="M736 152l14-46h34l14 46z" fill={c} /><path d="M726 158l-30 90h144l-30-90z" fill="rgba(243,219,140,.25)" stroke="none" /></>}
      {item === "globe" && <><path d="M720 0v52" /><circle cx={720} cy={92} r={42} fill="#fbf6ec" /><path d="M684 74q36 12 72 0M679 92q41 12 82 0M684 110q36 12 72 0" stroke={c} strokeWidth={2} fill="none" /></>}
      {item === "fairy" && <><path d="M300 22q110 50 220 8t220 6 360-14" fill="none" strokeWidth={2} />{range(17).map((i) => <circle key={i} cx={316 + i * 46} cy={[34, 44, 48, 44, 34, 28, 26, 28, 32, 38, 40, 38, 33, 30, 27, 25, 23][i] + 6} r={7} fill={i % 2 ? "#f3db8c" : c} strokeWidth={1.8} />)}</>}
    </g>
  ),
  rug: (item, c) => (
    <g {...line}>
      {item === "round" && <><ellipse cx={560} cy={402} rx={230} ry={34} fill={c} /><ellipse cx={560} cy={402} rx={170} ry={24} fill="none" stroke="#fbf6ec" strokeWidth={5} /><ellipse cx={560} cy={402} rx={96} ry={13} fill="#a9553f" strokeWidth={2} /></>}
      {item === "long" && <><path d="M320 378h480l40 48H280z" fill={c} /><path d="M312 388h496M288 416h544" stroke="#fbf6ec" strokeWidth={5} />{range(9).map((i) => <path key={i} d={`M${276 - 0} ${382 + i * 5}l-12 3M${840} ${382 + i * 5}l12 3`} strokeWidth={1.6} transform={`translate(${i > 4 ? 0 : 0} 0)`} />)}</>}
      {item === "check" && <><path d="M330 378h460l36 48H294z" fill="#fbf6ec" />{range(8).map((i) => <path key={i} d={`M${330 + i * 58} 378h29l${(i - 3.5) * 5 + 2} 48h-33z`} fill={c} stroke="none" opacity={0.75} />)}<path d="M312 394h498v14H300z" fill={c} stroke="none" opacity={0.6} /><path d="M330 378h460l36 48H294z" fill="none" /></>}
    </g>
  ),
  sofa: (item, c) => (
    <g {...line}>
      {item === "sofa" && <><path d="M400 340V244q0-22 24-22h266q24 0 24 22v96z" fill={c} /><path d="M557 226v70" stroke="rgba(59,43,34,.4)" /><path d="M390 372v-84q0-20 22-20t22 20v84zM680 372v-84q0-20 22-20t22 20v84z" fill={darken(c, 0.85)} /><path d="M434 372v-66h246v66z" fill={c} /><path d="M557 306v50M434 352h246" stroke="rgba(59,43,34,.4)" /><path d="M404 372v14M710 372v14" strokeWidth={8} /></>}
      {item === "chairs" && [400, 590].map((x) => <g key={x}><path d={`M${x} 340v-92q0-24 24-24h76q24 0 24 24v92z`} fill={c} /><path d={`M${x - 8} 372v-74q0-16 18-16t18 16v74zM${x + 96} 372v-74q0-16 18-16t18 16v74z`} fill={darken(c, 0.85)} /><path d={`M${x + 28} 372v-60h68v60z`} fill={c} /><path d={`M${x + 4} 372v14M${x + 120} 372v14`} strokeWidth={8} /></g>)}
      {item === "bench" && <><path d="M390 372v-66h334v66z" fill="#f6eddc" /><path d="M404 372v-52h96v52M510 372v-52h96v52M616 372v-52h96v52" fill="none" strokeWidth={2} /><path d="M384 306h346v-18q0-6-6-6H390q-6 0-6 6z" fill={c} /><path d="M400 282v-46h54v46zM660 282v-46h54v46z" fill="#f3db8c" /></>}
    </g>
  ),
  plant: (item, c) => (
    <g {...line}>
      {item !== "none" && <path d="M296 386l-8-52h66l-8 52z" fill="#b5673f" />}
      {item === "cheese" && <><path d="M321 334c-2-50-8-70-30-96M321 334c4-60 14-80 30-104M321 334v-120" fill="none" stroke="#3f5a3a" strokeWidth={4} /><path d="M292 240c-34 4-40-30-30-44 24 0 40 20 30 44zM350 232c34 0 42-32 30-46-24 2-40 22-30 46zM321 216c-26-14-20-50 2-60 20 12 24 46-2 60z" fill={c} /></>}
      {item === "cactus" && <><path d="M304 334V250q0-18 17-18t17 18v84z" fill={c} /><path d="M304 300h-10q-12 0-12-14v-14M338 290h8q12 0 12-14v-16" stroke={INK} strokeWidth={17} fill="none" /><path d="M304 300h-10q-12 0-12-14v-14M338 290h8q12 0 12-14v-16" stroke={c} strokeWidth={11.5} fill="none" /><path d="M312 252v70M322 244v84M331 252v70" stroke="rgba(59,43,34,.35)" strokeWidth={1.8} /><circle cx={321} cy={230} r={7} fill="#e58a6c" strokeWidth={2} /></>}
      {item === "fern" && range(9).map((i) => <path key={i} d={`M321 334q${(i - 4) * 14} ${-96 + Math.abs(i - 4) * 10} ${(i - 4) * 25} ${-58 + Math.abs(i - 4) * 14}`} fill="none" stroke={i % 2 ? c : darken(c, 0.8)} strokeWidth={8} />)}
      {item === "none" && <><path d="M296 386l-8-52h66l-8 52z" fill="#b5673f" /><path d="M321 334q-2-30 12-38 12-4 16 6" fill="none" stroke="#8a7a5a" strokeWidth={4} /></>}
    </g>
  ),
};

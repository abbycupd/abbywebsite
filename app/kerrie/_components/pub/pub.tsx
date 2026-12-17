"use client";

import { useState } from "react";
import s from "./pub.module.css";
import { Room, Spot, Tabs, line, range, useTab } from "../rooms/room";
import { Dog, Someone } from "../rooms/us";
import { useLooks } from "../town/wardrobe";
import { Pool } from "./pool";
import { Quiz } from "./quiz";
import { useLexicon } from "../../_lib/lexicon";
import { useData } from "../../_lib/store";

const TABS = [["pool", "the pool table"], ["quiz", "the quiz"]] as const;

export function Pub() {
  const lex = useLexicon();
  const { data, me } = useData();
  const looks = useLooks();
  const [tab, setTab] = useTab(["pool", "quiz"] as const, "pool");
  const [roar, setRoar] = useState(0);
  const myGo = data.matches.some((m) => m.game === "pool" && m.turn === me);
  return (
    <Room
      title={lex.pubName.toLowerCase()}
      meta={myGo ? "it's your go on the pool table" : undefined}
      tabs={<Tabs label="In the pub" tabs={TABS} value={tab} onPick={setTab} />}
      scene={
        <svg viewBox="0 0 1100 400" preserveAspectRatio="xMidYMax slice" role="group" aria-label="Inside the pub: a fire, a bar, a pool table and a quiz board">
          {/* walls: cream above, bottle green panelling below */}
          <rect width={1100} height={400} fill="#e3cfa4" />
          {range(28).map((i) => (
            <path key={i} d={`M${i * 41} 0q10 60 0 120t0 110`} stroke="rgba(125,80,52,.13)" strokeWidth={9} fill="none" />
          ))}
          <rect y={206} width={1100} height={126} fill="#2f5a4e" {...line} />
          {range(16).map((i) => (
            <rect key={i} x={10 + i * 70} y={222} width={52} height={92} fill="none" stroke="rgba(0,0,0,.25)" strokeWidth={3} />
          ))}
          <path d="M0 206h1100" stroke="#7d5034" strokeWidth={10} />
          <rect y={332} width={1100} height={68} fill="#8a5a3b" />
          {range(12).map((i) => (
            <path key={i} d={`M${i * 98 + 20} 332l-34 68`} stroke="rgba(59,43,34,.3)" strokeWidth={2.4} />
          ))}
          <path d="M0 332h1100" stroke="#3b2b22" strokeWidth={4} />

          {/* the fire */}
          <Spot label="Poke the fire" onPress={() => setRoar((n) => n + 1)}>
            <path d="M44 332V150h214v182z" fill="#a4513b" {...line} />
            {range(7).map((i) => (
              <path key={i} d={`M46 ${174 + i * 23}h210`} stroke="rgba(59,43,34,.35)" strokeWidth={2} />
            ))}
            <path d="M28 150h246v-18H28z" fill="#7d5034" {...line} />
            <path d="M92 332v-92q59-52 118 0v92z" fill="#26201d" {...line} />
            <g key={roar} className={s.fire} data-roar={roar > 0 || undefined}>
              <path d="M112 326c-8-30 14-34 10-62 18 12 18 26 28 14 4-10 0-20 8-34 12 18 30 30 26 52 8-4 8-12 8-18 12 22 8 40 0 48z" fill="#d9732f" {...line} strokeWidth={2} />
              <path d="M128 326c-4-18 10-22 12-38 10 8 10 18 18 12 4 8 18 12 14 26z" fill="#f3c64f" />
            </g>
            <path d="M104 328l92-10M108 316l86 14" stroke="#583622" strokeWidth={10} strokeLinecap="round" />
          </Spot>
          <g {...line}>
            <path d="M60 132v-26h22v26zM66 106c-4-16 14-16 10 0" fill="#f6eddc" strokeWidth={2} />
            <path d="M112 132v-40h74v40z" fill="#6f8ea6" />
            <path d="M118 126c12-20 20-6 30-18s22 4 32-4" fill="none" stroke="#fbf6ec" />
            <path d="M214 132c-8-10-6-24 4-26s16 14 8 26z" fill="#d8a748" strokeWidth={2} />
          </g>

          {/* the snug: us, and the dog */}
          <path d="M290 332v-96q70-16 146 0v96z" fill="#7a2e2a" {...line} />
          {range(5).map((i) => (
            <circle key={i} cx={312 + i * 25} cy={254} r={3} fill="#3b2b22" />
          ))}
          <path d="M284 300h158v34H284z" fill="#8f3a34" {...line} />
          <Someone look={looks.abby} pose="sit" x={330} y={352} scale={1.12} />
          <Someone look={looks.kerrie} pose="sit" x={398} y={352} scale={1.12} />
          <g {...line}>
            <ellipse cx={364} cy={356} rx={54} ry={9} fill="#9c6f47" />
            <path d="M364 364v22M346 390h36" fill="none" strokeWidth={5} />
            <path d="M340 354v-22h15l-2 22zM376 354v-22h15l-2 22z" fill="#2f211b" strokeWidth={2} />
            <path d="M340 332h15v5h-15zM376 332h15v5h-15z" fill="#f3e3c3" strokeWidth={1.8} />
          </g>
          <Dog pose="sleep" x={232} y={382} scale={1.05} />

          {/* the bar */}
          <g {...line}>
            <path d="M490 206V44h246v162z" fill="#583622" />
            {[92, 140, 188].map((y, j) => (
              <g key={y}>
                <path d={`M498 ${y}h230`} stroke="#d9b076" strokeWidth={5} />
                {range(13).map((i) => (
                  <path key={i} d={`M${506 + i * 17} ${y - 3}v-${18 + ((i * 7 + j * 5) % 11)}q0-5 4-6v-7h4v7q4 1 4 6v${18 + ((i * 7 + j * 5) % 11)}z`} fill={["#5d7859", "#a9553f", "#d8a748", "#6f8ea6", "#e8dcc5"][(i + j * 2) % 5]} strokeWidth={1.5} />
                ))}
              </g>
            ))}
            <path d="M478 332V226h270v106z" fill="#6b4328" />
            <path d="M468 226h290v-16H468z" fill="#9c6f47" />
            {range(4).map((i) => (
              <path key={i} d={`M${492 + i * 64} 244h50v74h-50z`} fill="none" stroke="rgba(0,0,0,.35)" />
            ))}
            {range(3).map((i) => (
              <g key={i} transform={`translate(${560 + i * 40} 210)`}>
                <path d="M-5 0v-22h10V0z" fill="#d8a748" strokeWidth={2} />
                <path d="M-6 -22l2-22h8l2 22z" fill={["#2f211b", "#7a2e2a", "#2f5a4e"][i]} strokeWidth={2} />
              </g>
            ))}
            {range(3).map((i) => (
              <g key={i} transform={`translate(${520 + i * 92} 384)`}>
                <path d="M-14 0l6-38M14 0l-6-38M-10 -18h20" fill="none" strokeWidth={4} />
                <ellipse cy={-40} rx={19} ry={6} fill="#a9553f" />
              </g>
            ))}
          </g>

          <Spot label="The quiz board" onPress={() => setTab("quiz")}>
            <g transform="translate(772 66) scale(.82)" {...line}>
              <path d="M0 0h124v122H0z" fill="#7d5034" />
              <path d="M9 9h106v104H9z" fill="#2c3a35" />
              <text x={62} y={44} textAnchor="middle" fill="#f3db8c" stroke="none" style={{ fontFamily: "var(--k-font-hand), cursive", fontSize: 31, fontWeight: 700 }}>
                quiz
              </text>
              <text x={62} y={70} textAnchor="middle" fill="#f3ecdb" stroke="none" style={{ fontFamily: "var(--k-font-hand), cursive", fontSize: 20 }}>
                every night
              </text>
              <path d="M34 88q28 10 56-2" stroke="#e58a6c" fill="none" />
            </g>
          </Spot>

          <Spot label="The pool table" onPress={() => setTab("pool")}>
            <path d="M922 0v134M1014 0v134" stroke="#3b2b22" strokeWidth={2.4} />
            <path d="M884 162l22-28h124l22 28z" fill="#2f5a4e" {...line} />
            <path d="M808 350l24 38h14l-10-38zM1064 350l-24 38h-14l10-38z" fill="#583622" {...line} />
            <path d="M790 350v-24h292v24z" fill="#7d5034" {...line} />
            <path d="M790 326l40-48h212l40 48z" fill="#7d5034" {...line} />
            <path d="M810 320l32-36h188l32 36z" fill="#3d7396" {...line} strokeWidth={2} />
            {[[910, 300, "#b5432f"], [932, 304, "#e2b23c"], [922, 296, "#b5432f"], [946, 298, "#2b2522"], [936, 291, "#e2b23c"], [860, 306, "#fbf6ec"]].map(([x, y, c]) => (
              <circle key={`${x}`} cx={x} cy={y} r={5.4} fill={String(c)} stroke="#3b2b22" strokeWidth={1.6} />
            ))}
            <path d="M760 336L852 308" stroke="#3b2b22" strokeWidth={6} strokeLinecap="round" />
            <path d="M760 336L852 308" stroke="#d9b076" strokeWidth={3} strokeLinecap="round" />
          </Spot>
        </svg>
      }
    >
      {tab === "pool" ? <Pool /> : <Quiz />}
    </Room>
  );
}

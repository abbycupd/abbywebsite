"use client";

import { useState } from "react";
import k from "../../kerrie.module.css";
import r from "../rooms/rooms.module.css";
import g from "./games.module.css";
import { Nothing, Room, Section, Spot, line, range } from "../rooms/room";
import { useLedger } from "../rooms/use-ledger";
import { currentQuery } from "../../_lib/url";
import { linkHost, safeLink } from "../../_lib/links";
import { useCollection, useData } from "../../_lib/store";
import { useEffect } from "react";
import { Snake } from "./snake";
import { Memory } from "./memory";
import { DailyWord } from "./word";
import { Hockey } from "./hockey";
import { Grid } from "./grid";

const GAMES = [
  { id: "snake", name: "Long Scarf", body: "#c4553f", says: "Knit, and don't look back." },
  { id: "hockey", name: "Air Hockey", body: "#6f8ea6", says: "First to seven. Mind your knuckles." },
  { id: "word", name: "Daily Word", body: "#5d7859", says: "Five letters, six goes, once a day." },
  { id: "memory", name: "Pairs", body: "#d8a748", says: "Where was the lemon?" },
  { id: "connect4", name: "Four in a Row", body: "#33465b", says: "The computer, the sofa, or by post." },
  { id: "noughts", name: "Noughts & Crosses", body: "#8a5a7a", says: "Still the best use of a napkin." },
] as const;
type Id = (typeof GAMES)[number]["id"];

const SCREEN: Record<Id, JSX.Element> = {
  snake: <path d="M-22 14h14v-20h16v14h14" stroke="#f3db8c" strokeWidth={7} fill="none" />,
  hockey: <><path d="M-26 0h52" stroke="#a9553f" strokeWidth={3} /><circle cx={-8} cy={-10} r={6} fill="#f3ecdb" /><circle cx={10} cy={12} r={9} fill="#c4553f" /></>,
  word: <>{range(3).map((i) => <rect key={i} x={-24 + i * 17} y={-8} width={14} height={16} fill={["#5d7859", "#d8a748", "#b9a88e"][i]} strokeWidth={2} />)}</>,
  memory: <>{range(4).map((i) => <rect key={i} x={-20 + (i % 2) * 22} y={-20 + Math.floor(i / 2) * 21} width={17} height={18} fill={i === 1 || i === 2 ? "#f3db8c" : "#c4553f"} strokeWidth={2} />)}</>,
  connect4: <>{range(6).map((i) => <circle key={i} cx={-18 + (i % 3) * 18} cy={-9 + Math.floor(i / 3) * 18} r={7} fill={["#f3ecdb", "#c4553f", "#e2b23c", "#c4553f", "#e2b23c", "#c4553f"][i]} strokeWidth={2} />)}</>,
  noughts: <><path d="M-8 -22v44M9 -22v44M-24 -8h48M-24 9h48" stroke="#f3ecdb" strokeWidth={3} fill="none" /><circle r={5} fill="none" stroke="#a9c1c8" strokeWidth={3} /><path d="M-21 -20l8 8M-13 -20l-8 8" stroke="#e58a6c" strokeWidth={3} /></>,
};

function Cabinet({ x, game, lit }: { x: number; game: (typeof GAMES)[number]; lit: boolean }) {
  return (
    <g transform={`translate(${x} 300)`} {...line}>
      <path d="M-56 0l4-84-8-70 10-62h100l10 62-8 70 4 84z" fill={game.body} />
      <path d="M-47 -210h94l5 30h-104z" fill={lit ? "#f7e3a0" : "#e8dcc5"} />
      <text y={-189} textAnchor="middle" style={{ fontFamily: "var(--k-font-hand), cursive", fontSize: game.name.length > 13 ? 14 : 17, fontWeight: 700 }} fill="#3b2b22" stroke="none">
        {game.name}
      </text>
      <path d="M-42 -172h84l5 66h-94z" fill="#26302c" />
      <g transform="translate(0 -139) scale(.95)">{SCREEN[game.id]}</g>
      <path d="M-54 -98h108l8 18h-124z" fill="#3b2b22" />
      <path d="M-30 -90v-14" strokeWidth={4} stroke="#8a7a6c" />
      <circle cx={-30} cy={-106} r={6} fill="#c4553f" />
      <circle cx={8} cy={-89} r={4.5} fill="#d8a748" strokeWidth={1.8} />
      <circle cx={24} cy={-89} r={4.5} fill="#93a98a" strokeWidth={1.8} />
      <path d="M-14 -60h28v26h-28z" fill="#e8dcc5" strokeWidth={2} />
      <path d="M-5 -54h10" strokeWidth={3} />
      <path d="M-40 -70v58M40 -70v58" stroke="rgba(59,43,34,.35)" />
    </g>
  );
}

export function Arcade() {
  const [on, setOn] = useState<Id>("snake");
  useEffect(() => {
    const want = currentQuery().get("at");
    if (GAMES.some((x) => x.id === want)) setOn(want as Id);
  }, []);
  const pick = (id: Id) => {
    setOn(id);
    requestAnimationFrame(() => document.getElementById("cabinet")?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" }));
  };
  const game = GAMES.find((x) => x.id === on)!;
  const { me } = useData();
  const waiting = useCollection("matches").items.filter((m) => m.turn === me && m.game !== "pool");

  return (
    <Room
      title="the arcade" place="arcade"
      meta={waiting.length ? `${waiting.length === 1 ? "one game is" : `${waiting.length} games are`} waiting for your go` : "free play, always"}
      scene={
        <>
          <svg viewBox="0 0 1000 340" preserveAspectRatio="xMidYMax slice" role="group" aria-label="Six arcade machines" className={g.scene}>
            <rect width={1000} height={340} fill="#3f5a56" />
            {range(26).map((i) => (
              <path key={i} d={`M${i * 40} 0v262`} stroke="rgba(0,0,0,.12)" strokeWidth={2} />
            ))}
            <rect y={262} width={1000} height={78} fill="#7a4453" />
            {range(34).map((i) => (
              <path key={i} d={`M${(i * 61) % 1000} ${276 + (i % 4) * 16}l9 6-9 6-9-6z`} fill={["#d8a748", "#6f8ea6", "#c98f86"][i % 3]} opacity={0.75} />
            ))}
            <path d="M0 262h1000" stroke="#3b2b22" strokeWidth={4} />
            <path d="M0 26q125 34 250 0t250 0 250 0 250 0" fill="none" stroke="#3b2b22" strokeWidth={2} />
            {range(25).map((i) => (
              <circle key={i} cx={20 + i * 40} cy={26 + Math.sin(((20 + i * 40) / 250) * Math.PI) ** 2 * 14} r={6} fill={["#f3db8c", "#e58a6c", "#a9c1c8"][i % 3]} stroke="#3b2b22" strokeWidth={2} />
            ))}
            {GAMES.map((x, i) => (
              <Spot key={x.id} label={`Play ${x.name}`} onPress={() => pick(x.id)}>
                <Cabinet x={88 + i * 165} game={x} lit={on === x.id} />
              </Spot>
            ))}
          </svg>
          <div className={g.pick} role="group" aria-label="Choose a game">
            {GAMES.map((x) => (
              <button key={x.id} type="button" aria-pressed={on === x.id} onClick={() => pick(x.id)}>
                {x.name}
              </button>
            ))}
          </div>
        </>
      }
    >
      <Section id="cabinet" title={game.name}>
        <p className={g.says}>{game.says}</p>
        {on === "snake" && <Snake />}
        {on === "hockey" && <Hockey />}
        {on === "word" && <DailyWord />}
        {on === "memory" && <Memory />}
        {on === "connect4" && <Grid key="c" game="connect4" />}
        {on === "noughts" && <Grid key="n" game="noughts" />}
      </Section>
      <OurGames />
    </Room>
  );
}

/** Games that live on other people's websites. They open over there. */
function OurGames() {
  const { items, edit, ui } = useLedger<"links">("links", {
    prefix: "link-",
    blank: () => ({ id: "", label: "", url: "", note: "", shelf: "games" }),
    fields: [
      { key: "label", kind: "text", label: "what's it called?", required: true, max: 40 },
      { key: "url", kind: "text", label: "where is it?", required: true, max: 400, placeholder: "https://" },
      { key: "note", kind: "text", label: "a word about it", max: 90 },
    ],
    titles: ["Put a game on the shelf", "Change this one"],
    saved: ["It's on the shelf.", "Changed."],
  });
  const games = items.filter((l) => l.shelf === "games");
  return (
    <Section
      title="Our games"
      action={
        <button type="button" className={k.btn} onClick={() => edit()}>
          add one
        </button>
      }
    >
      {games.length ? (
        <ul className={g.shelf}>
          {games.map((l, i) => (
            <li key={l.id} style={{ "--box": ["#c4553f", "#33465b", "#5d7859", "#d8a748", "#8a5a7a"][i % 5] } as React.CSSProperties}>
              <a href={safeLink(l.url) || undefined} target="_blank" rel="noopener noreferrer">
                <strong>{l.label}</strong>
                <span>{l.note || linkHost(l.url)}</span>
                <span className={k.srOnly}> (opens in a new tab)</span>
              </a>
              <button type="button" className={r.quiet} aria-label={`Edit ${l.label}`} onClick={() => edit(l)}>
                edit
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <Nothing>The shelf&apos;s empty. Add a game you play somewhere else.</Nothing>
      )}
      {ui}
    </Section>
  );
}

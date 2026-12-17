"use client";

import { useEffect, useMemo, useState } from "react";
import k from "../../kerrie.module.css";
import g from "./games.module.css";
import { Board, useScore } from "../rooms/use-score";
import { useToast } from "../providers";
import { useData } from "../../_lib/store";
import { PEOPLE, PERSON_IDS } from "../../_lib/types";
import { markGuess, parseWord, streakAfter, wordFor, type Mark } from "../../_lib/games/word";
import { cx, todayIso } from "../../_lib/util";
import { range } from "../rooms/room";

const ROWS = ["qwertyuiop", "asdfghjkl", "↵zxcvbnm⌫"];
const SAYS: Record<Mark, string> = { here: "right place", near: "wrong place", no: "not in it" };
const HOW = ["", "Unreal.", "Two!", "Very smart.", "Grand.", "Got there.", "Phew."];

export function DailyWord() {
  const { me, data } = useData();
  const { rows, report } = useScore("word");
  const toast = useToast();
  const [day] = useState(todayIso);
  const ours = useMemo(() => data.words.filter((w) => w.createdAt.slice(0, 10) < day).map((w) => w.word), [data.words, day]);
  // Once somebody has guessed today, the list can grow without moving the goalposts.
  const answer = useMemo(() => wordFor(day, ours), [day, ours]);
  const state = parseWord(rows[me]?.state, day);
  const guesses = state.guesses;
  const won = guesses.includes(answer);
  const over = won || guesses.length >= 6;
  const [typing, setTyping] = useState("");
  const [shake, setShake] = useState(0);
  const other = PERSON_IDS.find((p) => p !== me)!;
  const theirs = parseWord(rows[other]?.state, day).guesses;
  const theyDone = theirs.includes(answer) || theirs.length >= 6;

  const marks: Record<string, Mark> = {};
  for (const guess of guesses)
    markGuess(guess, answer).forEach((m, i) => {
      const ch = guess[i];
      if (m === "here" || (m === "near" && marks[ch] !== "here") || !marks[ch]) marks[ch] = m;
    });

  const enter = () => {
    if (over) return;
    if (typing.length < 5) {
      setShake((n) => n + 1);
      return toast("Five letters.");
    }
    if (guesses.includes(typing)) {
      setShake((n) => n + 1);
      return toast("You've tried that one.");
    }
    const all = [...guesses, typing];
    const right = typing === answer;
    const done = right || all.length >= 6;
    const streak = right ? streakAfter(state, day) : done ? 0 : state.streak;
    setTyping("");
    void report(right ? streak : 0, { won: right, unfinished: !done, quiet: true, state: JSON.stringify({ day, guesses: all, streak, lastWin: right ? day : state.lastWin }) });
  };
  const press = (key: string) => {
    if (over) return;
    if (key === "↵") enter();
    else if (key === "⌫") setTyping((t) => t.slice(0, -1));
    else if (/^[a-z]$/.test(key)) setTyping((t) => (t.length < 5 ? t + key : t));
  };
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || document.querySelector("dialog[open]") || /INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement).tagName)) return;
      const key = e.key === "Enter" ? "↵" : e.key === "Backspace" ? "⌫" : e.key.toLowerCase();
      const button = (e.target as HTMLElement).tagName === "BUTTON" ? (e.target as HTMLElement) : null;
      if (key === "↵" && button) return;
      if (/^([a-z]|↵|⌫)$/.test(key)) {
        e.preventDefault();
        button?.blur(); // so Enter sends the word and doesn't press the last thing clicked
        press(key);
      }
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  });

  return (
    <div className={g.play}>
      <div>
        <div className={g.word}>
          {range(6).map((row) => {
            const said = guesses[row];
            const now = row === guesses.length && !over;
            const letters = said ?? (now ? typing : "");
            const m = said ? markGuess(said, answer) : null;
            return (
              <div key={now ? `now-${shake}` : row} className={cx(g.wordRow, now && shake > 0 && g.shake)} role="img" aria-label={m ? said.split("").map((c, i) => `${c}, ${SAYS[m[i]]}`).join("; ") : now ? `typing: ${typing || "nothing yet"}` : "an empty row"}>
                {range(5).map((i) => (
                  <span key={i} className={cx(g.tile, m && g[`tile_${m[i]}`], letters[i] && !m && g.tileTyped)} style={m ? { animationDelay: `${i * 90}ms` } : undefined}>
                    {letters[i] ?? ""}
                  </span>
                ))}
              </div>
            );
          })}
        </div>
        <p className={g.status} aria-live="polite">
          {won ? `${HOW[guesses.length]} Back tomorrow for another.` : over ? `It was "${answer}". Tomorrow's will be easier.` : "Guess the word in six. It's the same one for both of us."}
        </p>
        {!over && (
          <div className={g.keys}>
            {ROWS.map((r) => (
              <div key={r}>
                {Array.from(r).map((c) => (
                  <button key={c} type="button" className={cx(marks[c] && g[`key_${marks[c]}`], (c === "↵" || c === "⌫") && g.keyWide)} aria-label={c === "↵" ? "enter" : c === "⌫" ? "delete" : `${c}${marks[c] ? `, ${SAYS[marks[c]]}` : ""}`} onClick={() => press(c)}>
                    {c === "↵" ? "enter" : c === "⌫" ? "del" : c}
                  </button>
                ))}
              </div>
            ))}
          </div>
        )}
      </div>
      <div className={g.side}>
        <Board title="longest streak" rows={rows} say={(s) => `${s.best} ${s.best === 1 ? "day" : "days"}`} />
        <div className={g.note}>
          <strong>{PEOPLE[other].name} today</strong>
          {theyDone && over ? (
            <svg viewBox={`0 0 112 ${theirs.length * 22}`} width={130} role="img" aria-label={`${PEOPLE[other].name}'s guesses: ${theirs.join(", ")}`}>
              {theirs.map((w, y) => markGuess(w, answer).map((m, x) => <rect key={`${x}.${y}`} x={x * 22 + 2} y={y * 22 + 2} width={18} height={18} fill={m === "here" ? "#5d7859" : m === "near" ? "#d8a748" : "#b9a88e"} stroke="#3b2b22" strokeWidth={1.8} />))}
            </svg>
          ) : (
            <span>{theyDone ? (theirs.includes(answer) ? `Got it in ${theirs.length}. No peeking until you're done.` : "Finished. Ask gently.") : theirs.length ? `Part-way through, on guess ${theirs.length + 1}.` : "Hasn't had a go yet."}</span>
          )}
        </div>
        <p className={k.fieldHint}>Any five letters will do for a guess. Now and then the answer is one of our own, from the dictionary.</p>
      </div>
    </div>
  );
}

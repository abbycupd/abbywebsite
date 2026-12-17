"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import k from "../../kerrie.module.css";
import r from "../rooms/rooms.module.css";
import g from "../arcade/games.module.css";
import s from "./pub.module.css";
import { Board, useScore } from "../rooms/use-score";
import { useLedger } from "../rooms/use-ledger";
import { Nothing, Section } from "../rooms/room";
import { useData } from "../../_lib/store";
import { PEOPLE, PERSON_IDS, type GameScore } from "../../_lib/types";
import { pointsForAnswer, roundFor, type Ask } from "../../_lib/games/quiz";
import { cx, newId, todayIso } from "../../_lib/util";

const TIME = 20;
interface Tonight { day: string; score: number; right: number }
const tonightOf = (row: GameScore | undefined, day: string): Tonight | null => {
  try {
    const t = JSON.parse(row?.state || "null") as Tonight | null;
    return t && t.day === day ? t : null;
  } catch {
    return null;
  }
};

/** A pint that empties while you think. */
function Pint({ left }: { left: number }) {
  return (
    <svg viewBox="0 0 60 80" width={58} height={78} role="img" aria-label={`${Math.ceil(left * TIME)} seconds left`}>
      <clipPath id="pint">
        <path d="M11 10h38l-5 62H16z" />
      </clipPath>
      <g clipPath="url(#pint)">
        <rect width={60} height={80} fill="#e8e2d4" />
        <rect x={0} y={72 - 58 * left} width={60} height={60} fill="#2f211b" />
        <rect x={0} y={72 - 58 * left} width={60} height={left > 0.02 ? 9 : 0} fill="#f3e3c3" />
      </g>
      <path d="M11 10h38l-5 62H16z" fill="none" stroke="#3b2b22" strokeWidth={3} strokeLinejoin="round" />
    </svg>
  );
}

export function Quiz() {
  const { me, data } = useData();
  const { rows, report } = useScore("quiz");
  const [day] = useState(todayIso);
  const [round, setRound] = useState<{ asks: Ask[]; tonight: boolean } | null>(null);
  const [at, setAt] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [right, setRight] = useState(0);
  const [left, setLeft] = useState(1);
  const mineTonight = tonightOf(rows[me], day);
  const other = PERSON_IDS.find((p) => p !== me)!;
  const theirs = tonightOf(rows[other], day);
  const ours = useMemo(() => data.quiz.filter((q) => q.createdAt.slice(0, 10) < day), [data.quiz, day]);

  const begin = (tonight: boolean) => {
    setRound({ asks: roundFor(tonight ? day : newId(), ours), tonight });
    setAt(0);
    setPicked(null);
    setScore(0);
    setRight(0);
    setLeft(1);
  };
  const ask = round?.asks[at];
  const over = !!round && at >= round.asks.length;

  const answer = useCallback(
    (option: string) => {
      if (!ask || picked !== null) return;
      setPicked(option);
      const ok = option === ask.answer;
      setScore((n) => n + pointsForAnswer(ok, (1 - left) * TIME));
      if (ok) setRight((n) => n + 1);
    },
    [ask, picked, left],
  );
  useEffect(() => {
    if (!ask || picked !== null) return;
    const t = setTimeout(() => (left <= 0 ? answer("") : setLeft((l) => l - 0.1 / TIME)), 100);
    return () => clearTimeout(t);
  }, [ask, picked, left, answer]);

  const next = () => {
    const last = round && at + 1 >= round.asks.length;
    setAt(at + 1);
    setPicked(null);
    setLeft(1);
    if (last) void report(score, { won: right === round.asks.length, ...(round.tonight ? { state: JSON.stringify({ day, score, right }) } : {}) });
  };

  return (
    <>
      <div className={g.play}>
        <div className={s.sheet}>
          {!round && (
            <>
              <h3>Tonight&apos;s quiz</h3>
              <p>Ten questions, twenty seconds each. The same ten for both of us, one go each. Quicker answers are worth a bit more.</p>
              {mineTonight ? (
                <p>
                  You got {mineTonight.right} right for {mineTonight.score} points.{" "}
                  {theirs ? (theirs.score === mineTonight.score ? `So did ${PEOPLE[other].name}. Unbelievable.` : `${PEOPLE[other].name} got ${theirs.right} right for ${theirs.score}.`) : `${PEOPLE[other].name} hasn't sat it yet.`}
                </p>
              ) : (
                theirs && <p>{PEOPLE[other].name} has already sat it. No hints.</p>
              )}
              <div className={k.chips}>
                {!mineTonight && (
                  <button type="button" className={`${k.btn} ${k.btnPrimary}`} onClick={() => begin(true)}>
                    pencils ready
                  </button>
                )}
                <button type="button" className={k.btn} onClick={() => begin(false)}>
                  a practice round
                </button>
              </div>
            </>
          )}
          {round && ask && (
            <>
              <div className={s.askTop}>
                <span>
                  Question {at + 1} of {round.asks.length}
                  {ask.ours && ", one of ours"}
                </span>
                <Pint left={picked === null ? Math.max(0, left) : left} />
              </div>
              <h3>{ask.question}</h3>
              <div className={s.answers}>
                {ask.options.map((o, i) => (
                  <button key={o} type="button" disabled={picked !== null} className={cx(picked !== null && o === ask.answer && s.correct, picked === o && o !== ask.answer && s.wrong)} onClick={() => answer(o)}>
                    <b>{"abcd"[i]}</b> {o}
                  </button>
                ))}
              </div>
              <div className={s.askEnd} aria-live="polite">
                {picked !== null && (
                  <>
                    <span>{picked === ask.answer ? "Right." : picked ? `It was ${ask.answer}.` : `Time! It was ${ask.answer}.`}</span>
                    <button type="button" className={`${k.btn} ${k.btnPrimary}`} onClick={next} autoFocus>
                      {at + 1 === round.asks.length ? "hand it in" : "next"}
                    </button>
                  </>
                )}
              </div>
            </>
          )}
          {over && (
            <>
              <h3>
                {right} out of {round.asks.length}
              </h3>
              <p>
                {score} points.{" "}
                {right === 10 ? "Accusations of cheating from the next table." : right >= 7 ? "A respectable table." : right >= 4 ? "The picture round would have saved you." : "It's the taking part."}
              </p>
              <button type="button" className={k.btn} onClick={() => setRound(null)}>
                back to the bar
              </button>
            </>
          )}
        </div>
        <Board title="best round" rows={rows} />
      </div>
      <OurQuestions />
    </>
  );
}

function OurQuestions() {
  const { items, edit, ui } = useLedger<"quiz">("quiz", {
    prefix: "quiz-",
    blank: () => ({ id: "", question: "", answer: "", wrongA: "", wrongB: "", wrongC: "" }),
    fields: [
      { key: "question", kind: "textarea", label: "the question", max: 200 },
      { key: "answer", kind: "text", label: "the right answer", required: true, max: 80 },
      { key: "wrongA", kind: "text", label: "a wrong answer", required: true, max: 80 },
      { kind: "row", fields: [{ key: "wrongB", kind: "text", label: "another", max: 80 }, { key: "wrongC", kind: "text", label: "and another", max: 80 }] },
    ],
    titles: ["Write a question", "Change the question"],
    saved: ["In the box. It can come up from tomorrow.", "Changed."],
    tidy: (d) => (d.question.trim() ? (new Set([d.answer, d.wrongA, d.wrongB, d.wrongC].filter(Boolean).map((x) => x.trim().toLowerCase())).size < [d.answer, d.wrongA, d.wrongB, d.wrongC].filter(Boolean).length ? "Two of those answers are the same." : d) : "It needs a question."),
  });
  const { me } = useData();
  const mine = items.filter((q) => q.createdBy === me);
  const theirs = items.length - mine.length;
  return (
    <div style={{ marginTop: 46 }}>
      <Section
        title="Questions we wrote"
        action={
          <button type="button" className={k.btn} onClick={() => edit()}>
            write one
          </button>
        }
      >
        {theirs > 0 && (
          <p>
            {PEOPLE[PERSON_IDS.find((p) => p !== me)!].name} has {theirs} in the box. You&apos;ll meet {theirs === 1 ? "it" : "them"} in a quiz.
          </p>
        )}
        {mine.length ? (
          <ul className={s.slips}>
            {mine.map((q) => (
              <li key={q.id}>
                {q.question} <em>{q.answer}</em>{" "}
                <button type="button" className={r.quiet} onClick={() => edit(q)}>
                  edit
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <Nothing>{theirs ? "None of yours yet." : "None yet. Up to three of ours turn up in every quiz."}</Nothing>
        )}
        {ui}
      </Section>
    </div>
  );
}

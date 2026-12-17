"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import k from "../../kerrie.module.css";
import g from "../arcade/games.module.css";
import s from "./barista.module.css";
import { Room, line, range } from "../rooms/room";
import { Board, useScore } from "../rooms/use-score";
import { Dog, Someone } from "../rooms/us";
import { useLooks } from "../town/wardrobe";
import { DOSE, DRINK, DRINKS, flowFor, markArt, markDose, markIce, markPour, markShot, markSteam, ordersFor, outOf100, SHOT, stars, TEMP, type Drink, type Order, type Stage } from "../../_lib/games/coffee";
import { useLexicon } from "../../_lib/lexicon";
import { useData } from "../../_lib/store";
import { PEOPLE, PERSON_IDS } from "../../_lib/types";
import { cx, newId } from "../../_lib/util";

interface Work {
  dose: number;
  shot: number;
  temp: number;
  foam: number;
  ice: number;
  fill: number;
  swing: number; // seconds the needle has been swinging
}
const CLEAN: Work = { dose: 0, shot: 0, temp: 5, foam: 0, ice: 0, fill: 0, swing: 0 };
/** -1..1, and quicker the longer you leave it. */
const needle = (t: number) => Math.sin(t * 2.6 + t * t * 0.12);

const SAYS: Record<Stage, (d: Drink) => string> = {
  grind: () => "Hold to grind. You're after 18 grams.",
  pull: () => "Start the shot, and stop it at 36 grams.",
  steam: (d) => `Steam it to about 60 degrees. Hold "stretch" for more foam. ${d.how}`,
  ice: (d) => `${d.ice === 4 ? "Four" : "Five"} lumps.`,
  pour: (d) => (d.cup === "tumbler" ? `Hold to pour the ${d.id === "icedamericano" ? "water" : "milk"}, up to the line.` : "Hold to pour. Stop just under the rim."),
  serve: (d) => (d.art ? "Finish the pattern when the jug's in the middle." : "Slide it along the bar. Stop it on the mat."),
};

const CUSTOMER = {
  them: { says: ["Hello. The usual?", "Me again."], good: "Oh, that's lovely.", bad: "It's… hot. Well done." },
  dog: { says: ["(puts one paw on the counter)"], good: "(tail, at speed)", bad: "(sniffs it, looks at you)" },
  sheep: { says: ["Baa. To go."], good: "Baa!", bad: "Meh." },
  gull: { says: ["I'll also be needing that pastry."], good: "Acceptable.", bad: "I've had better out of a bin." },
};

export function Barista() {
  const lex = useLexicon();
  const { me } = useData();
  const { rows, report } = useScore("coffee");
  const [orders, setOrders] = useState<Order[]>([]);
  const [at, setAt] = useState(0);
  const [stage, setStage] = useState(0);
  const [marks, setMarks] = useState<number[]>([]);
  const [totals, setTotals] = useState<number[]>([]);
  const [w, setW] = useState<Work>(CLEAN);
  const [holding, setHolding] = useState(false); // grinding, pouring, stretching
  const [on, setOn] = useState(false); // the shot or the steam is running
  const [served, setServed] = useState(false);
  const other = PERSON_IDS.find((p) => p !== me)!;
  const order = orders[at];
  const drink = order ? DRINK[order.drink] : null;
  const now = drink && !served ? drink.stages[stage] : null;
  const ticking = (now === "grind" && holding) || (now === "pull" && on) || (now === "steam" && on) || (now === "pour" && holding) || now === "serve";
  const stretch = useRef(false);
  stretch.current = now === "steam" && holding;

  useEffect(() => {
    if (!ticking) return;
    let raf = 0;
    let last = performance.now();
    const loop = (t: number) => {
      const dt = Math.min(0.05, (t - last) / 1000);
      last = t;
      setW((x) => {
        if (now === "grind") return { ...x, dose: Math.min(DOSE.max, x.dose + 7.5 * dt) };
        if (now === "pull") return { ...x, shot: Math.min(SHOT.max, x.shot + flowFor(x.dose) * dt) };
        if (now === "steam") return { ...x, temp: Math.min(TEMP.max, x.temp + 9 * dt), foam: Math.min(1, x.foam + (stretch.current ? 0.24 * dt : 0)) };
        if (now === "pour") return { ...x, fill: Math.min(1.1, x.fill + 0.34 * dt) };
        return { ...x, swing: x.swing + dt };
      });
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [ticking, now]);

  const start = () => {
    setOrders(ordersFor(newId()));
    setAt(0);
    setTotals([]);
    fresh();
  };
  const fresh = () => {
    setStage(0);
    setMarks([]);
    setW(CLEAN);
    setOn(false);
    setHolding(false);
    setServed(false);
  };
  const finish = useCallback(() => {
    if (!drink || !now) return;
    const mark = { grind: () => markDose(w.dose), pull: () => markShot(w.shot), steam: () => markSteam(drink, w.temp, w.foam), ice: () => markIce(drink, w.ice), pour: () => markPour(drink, w.fill), serve: () => markArt(Math.abs(needle(w.swing))) }[now]();
    const all = [...marks, mark];
    setMarks(all);
    setOn(false);
    setHolding(false);
    if (stage + 1 < drink.stages.length) return setStage(stage + 1);
    const score = outOf100(drink, all);
    const shift = [...totals, score];
    setTotals(shift);
    setServed(true);
    if (shift.length === orders.length) void report(shift.reduce((a, b) => a + b, 0), { won: shift.every((x) => x >= 75) });
  }, [drink, now, w, marks, stage, totals, orders.length, report]);

  // one button does whatever the moment needs
  const press = () => {
    if (now === "grind" || now === "pour") setHolding(true);
    else if (now === "pull") on ? finish() : setOn(true);
    else if (now === "steam") on ? finish() : setOn(true);
    else if (now === "ice") setW((x) => ({ ...x, ice: Math.min(8, x.ice + 1) }));
    else if (now === "serve") finish();
  };
  const lift = () => {
    if (now === "pour" && holding && w.fill > 0.02) finish();
    else if (now === "grind") setHolding(false);
  };
  const button = !now ? "" : { grind: holding ? "grinding…" : w.dose ? "a bit more" : "hold to grind", pull: on ? "stop!" : "start the shot", steam: on ? "that's hot enough" : "steam on", ice: "add a lump", pour: holding ? "let go to stop" : "hold to pour", serve: drink?.art ? "now!" : "stop!" }[now];

  const total = totals.reduce((a, b) => a + b, 0);
  const closed = orders.length > 0 && totals.length === orders.length && served;
  const score = totals[totals.length - 1] ?? 0;
  const who = order?.who ?? "them";
  const name = who === "them" ? PEOPLE[other].name : who === "dog" ? lex.dogName : who === "sheep" ? "A sheep" : "A gull";

  return (
    <Room title={lex.cafeGame.toLowerCase()} meta="five orders, then you can sit down">
      <div className={s.shift}>
        <div className={s.bar}>
          <Scene w={w} now={now} on={on} holding={holding} drink={drink} order={order} served={served} speech={!order ? "" : served ? CUSTOMER[who][score >= 65 ? "good" : "bad"] : stage === 0 ? CUSTOMER[who].says[at > 1 && who === "them" ? 1 : 0] : ""} />
          {!order && (
            <div className={g.over}>
              <p className={g.overTitle}>Apron on</p>
              <p>Grind, pull, steam or ice, pour, serve. Every step is marked out of twenty, and every drink out of a hundred.</p>
              <button type="button" className={`${k.btn} ${k.btnPrimary}`} onClick={start}>
                open up
              </button>
            </div>
          )}
        </div>
        {order && drink && (
          <div className={s.bench}>
            <div className={s.docket}>
              <strong>{drink.name}</strong>
              <span>
                for {name}, order {at + 1} of {orders.length}
              </span>
              <ol>
                {drink.stages.map((x, i) => (
                  <li key={x} className={cx(i === stage && !served && s.doing)}>
                    <span>{{ grind: "grind", pull: "espresso", steam: "milk", ice: "ice", pour: "pour", serve: drink.art ? "pattern" : "serve" }[x]}</span>
                    <b>{marks[i] ?? ""}</b>
                  </li>
                ))}
              </ol>
            </div>
            <div className={s.hands} aria-live="off">
              {now && (
                <>
                  <p>{SAYS[now](drink)}</p>
                  <Gauge now={now} w={w} drink={drink} />
                  <div className={s.buttons}>
                    {now === "steam" && (
                      <button type="button" className={cx(s.big, s.second)} data-down={holding || undefined} disabled={!on} onPointerDown={() => setHolding(true)} onPointerUp={() => setHolding(false)} onPointerLeave={() => setHolding(false)} onKeyDown={(e) => (e.key === " " || e.key === "Enter") && (e.preventDefault(), setHolding(true))} onKeyUp={() => setHolding(false)}>
                        stretch
                      </button>
                    )}
                    <button
                      key={now}
                      type="button"
                      className={s.big}
                      data-down={holding || undefined}
                      autoFocus={stage > 0}
                      onPointerDown={(e) => {
                        e.currentTarget.setPointerCapture?.(e.pointerId);
                        press();
                      }}
                      onPointerUp={lift}
                      onPointerCancel={lift}
                      onContextMenu={(e) => e.preventDefault()}
                      onKeyDown={(e) => {
                        if (e.key !== " " && e.key !== "Enter") return;
                        e.preventDefault();
                        if (!e.repeat) press();
                      }}
                      onKeyUp={(e) => (e.key === " " || e.key === "Enter") && lift()}
                    >
                      {button}
                    </button>
                    {((now === "grind" && w.dose > 4 && !holding) || (now === "ice" && w.ice > 0)) && (
                      <button type="button" className={cx(s.big, s.second)} onClick={finish}>
                        {now === "grind" ? "tamp it" : "that's plenty"}
                      </button>
                    )}
                  </div>
                </>
              )}
              {served && (
                <div aria-live="polite">
                  <p className={s.verdict}>
                    <span role="img" aria-label={`${stars(score)} beans out of three`}>
                      {range(3).map((i) => (
                        <svg key={i} viewBox="0 0 30 22" width={42} height={31} aria-hidden="true">
                          <ellipse cx={15} cy={11} rx={12} ry={8} fill={i < stars(score) ? "#7d5034" : "none"} stroke="#3b2b22" strokeWidth={2.2} transform="rotate(-18 15 11)" />
                          <path d="M5 14q8 1 10-3t10-3" stroke="#3b2b22" strokeWidth={2} fill="none" />
                        </svg>
                      ))}
                    </span>
                    {score} out of 100
                  </p>
                  {closed ? (
                    <p>
                      That&apos;s the shift: {total} out of {orders.length * 100}.{" "}
                      <button type="button" className={`${k.btn} ${k.btnPrimary}`} onClick={start}>
                        another shift
                      </button>
                    </p>
                  ) : (
                    <button
                      type="button"
                      className={`${k.btn} ${k.btnPrimary}`}
                      autoFocus
                      onClick={() => {
                        setAt(at + 1);
                        fresh();
                      }}
                    >
                      next, please
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
        <div className={s.below}>
          <Board title="best shift" rows={rows} say={(x) => `${x.best}`} />
          <dl className={s.menu}>
            {DRINKS.map((d) => (
              <div key={d.id}>
                <dt>{d.name}</dt>
                <dd>{d.how}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </Room>
  );
}

/** The scale under your hands, with the good bit marked. */
function Gauge({ now, w, drink }: { now: Stage; w: Work; drink: Drink }) {
  if (now === "ice") return <p className={s.read}>{w.ice} in the glass</p>;
  if (now === "serve") {
    const x = needle(w.swing);
    return (
      <div className={s.gauge} role="img" aria-label="A needle swinging. The middle is best.">
        <i style={{ left: "40%", width: "20%" }} />
        <b style={{ left: `${50 + x * 48}%` }} />
      </div>
    );
  }
  const one = (v: number, lo: number, hi: number, max: number, text: string) => (
    <div className={s.gaugeRow} key={text}>
      <div className={s.gauge} role="img" aria-label={text}>
        <i style={{ left: `${(lo / max) * 100}%`, width: `${((hi - lo) / max) * 100}%` }} />
        <em style={{ width: `${Math.min(100, (v / max) * 100)}%` }} />
      </div>
      <span className={s.read}>{text}</span>
    </div>
  );
  if (now === "grind") return one(w.dose, DOSE.lo, DOSE.hi, DOSE.max, `${w.dose.toFixed(1)} g`);
  if (now === "pull") return one(w.shot, SHOT.lo, SHOT.hi, SHOT.max, `${Math.round(w.shot)} g`);
  if (now === "pour") return one(w.fill, drink.milk - 0.04, drink.milk + 0.04, 1.1, w.fill > 1 ? "everywhere" : `${Math.round(w.fill * 100)}% full`);
  return (
    <>
      {one(w.temp, TEMP.lo, TEMP.hi, TEMP.max, `${Math.round(w.temp)}°`)}
      {one(w.foam, drink.foam[0], drink.foam[1], 1, w.foam < 0.15 ? "flat" : w.foam < 0.45 ? "silky" : w.foam < 0.65 ? "soft" : "cloud")}
    </>
  );
}

const COFFEE = "#4a2d1e";
const WITH_MILK = "#c99b6b";

function Scene({ w, now, on, holding, drink, order, served, speech }: { w: Work; now: Stage | null; on: boolean; holding: boolean; drink: Drink | null; order?: Order; served: boolean; speech: string }) {
  const looks = useLooks();
  const { me } = useData();
  const other = PERSON_IDS.find((p) => p !== me)!;
  const pulling = now === "pull" && on;
  const steaming = now === "steam" && on;
  const pouring = now === "pour" && holding;
  const cold = drink?.cup === "tumbler";
  const past = (x: Stage) => !!drink && (served || (now !== null && drink.stages.indexOf(now) > drink.stages.indexOf(x)));
  const level = Math.min(1, (w.shot / SHOT.max) * (drink?.cup === "demi" ? 1.1 : 0.34) + w.fill * (drink?.cup === "demi" ? 0 : 0.72));
  const swing = now === "serve" ? needle(w.swing) : 0;
  const settled = served ? needle(w.swing) : 0;
  const cupX = now === "serve" && !drink?.art ? 640 + swing * 110 : served ? 640 + (drink?.art ? 0 : settled * 110) : now === "pour" || (now === "serve" && drink?.art) ? 560 : now === "ice" ? 560 : 330;
  const tall = cold ? 84 : drink?.cup === "demi" ? 34 : 52;
  const wide = cold ? 56 : drink?.cup === "demi" ? 40 : 74;
  const top = 384 - tall;
  return (
    <svg viewBox="0 0 900 440" role="img" aria-label="Behind the counter of a café">
      <rect width={900} height={440} fill="#d9e0cf" />
      {range(15).flatMap((y) => range(19).map((x) => <rect key={`${x}.${y}`} x={x * 50 - (y % 2) * 25} y={y * 26} width={48} height={24} fill={(x * 3 + y) % 7 ? "#e6eadc" : "#b9c9b2"} />))}
      {/* shelf */}
      <g {...line}>
        <path d="M40 84h300v12H40z" fill="#9c6f47" />
        {range(6).map((i) => (
          <path key={i} d={`M${58 + i * 46} 84v-22h28v22zM${86 + i * 46} 68c9 0 9 11 0 11`} fill={["#fbf6ec", "#e8a98f", "#a9c1c8"][i % 3]} strokeWidth={2} />
        ))}
        <path d="M400 20h150v92H400z" fill="#2c3a35" />
        <path d="M400 20h150v92H400z" fill="none" stroke="#7d5034" strokeWidth={7} />
        <text x={475} y={58} textAnchor="middle" fill="#f3db8c" stroke="none" style={{ fontFamily: "var(--k-font-hand), cursive", fontSize: 27, fontWeight: 700 }}>
          {drink ? drink.name : "open"}
        </text>
        <text x={475} y={88} textAnchor="middle" fill="#f3ecdb" stroke="none" style={{ fontFamily: "var(--k-font-hand), cursive", fontSize: 21 }}>
          {drink ? (cold ? "over ice" : "nice and hot") : "come in"}
        </text>
      </g>

      {/* whoever's waiting, on the other side of the bar */}
      {order && (
        <g className={s.customer} key={`${order.who}${order.drink}`}>
          {order.who === "them" && <Someone look={looks[other]} x={772} y={474} scale={2.35} />}
          {order.who === "dog" && <Dog x={772} y={398} scale={1.9} flip />}
          {order.who === "sheep" && (
            <g transform="translate(772 250)" {...line}>
              <path d="M-52 80c-40-60 0-100 26-92 10-34 60-34 68 0 34-8 66 40 26 92z" fill="#fbf6ec" />
              <path d="M-22 0c0-20 44-20 44 0 4 34-6 52-22 52S-26 34-22 0z" fill="#3b2b22" />
              <path d="M-22 6c-18-8-30 2-28 10 10 8 20 4 28-2zM22 6c18-8 30 2 28 10-10 8-20 4-28-2z" fill="#3b2b22" />
              <path d="M-9 14h.1M9 14h.1" stroke="#fbf6ec" strokeWidth={8} />
              <path d="M-6 38q6 5 12 0" stroke="#fbf6ec" fill="none" />
            </g>
          )}
          {order.who === "gull" && (
            <g transform="translate(772 250)" {...line}>
              <path d="M-40 90c-14-60 4-118 40-118 34 0 52 30 46 118z" fill="#fbf6ec" />
              <path d="M10 20c30 6 44 30 40 70H14z" fill="#a9b3b6" />
              <path d="M-30 2l-38 12 40 8z" fill="#e2a83c" />
              <path d="M-12 -4h.1" strokeWidth={9} />
              <path d="M-22 -16l18 4" />
            </g>
          )}
          {speech && (
            <g className={s.speech}>
              <g transform="translate(-26 -22)">
              <path d="M590 132h168q10 0 10 10v34q0 10-10 10h-18l8 22-30-22H590q-10 0-10-10v-34q0-10 10-10z" fill="#fbf6ec" {...line} />
              <foreignObject x={586} y={136} width={176} height={46}>
                <div className={s.said}>{speech}</div>
              </foreignObject>
              </g>
            </g>
          )}
        </g>
      )}

      {/* grinder */}
      <g {...line} className={cx(now === "grind" && holding && s.buzz)}>
        <path d="M62 130h84l-16 62H78z" fill="rgba(205,219,220,.8)" />
        <path d={`M69 ${158}h70l-9 34H78z`} fill="#5a3826" />
        <path d="M56 130h96v-12H56z" fill="#33465b" />
        <path d="M66 192h76v66H66z" fill="#33465b" />
        <path d="M84 258h40l-8 18H92z" fill="#8a7a6c" />
        <path d="M60 384h92v-18h-24v-90H84v90H60z" fill="#33465b" />
        <circle cx={104} cy={226} r={9} fill="#d8a748" />
      </g>
      {now === "grind" && (
        <g {...line}>
          {holding && range(5).map((i) => <path key={i} className={s.fall} style={{ animationDelay: `${i * 70}ms` }} d={`M${97 + i * 4} 278h.1`} stroke={COFFEE} strokeWidth={5} />)}
          <path d={`M84 324q20 ${-w.dose * 1.5} 40 0z`} fill={COFFEE} strokeWidth={2} />
          <path d="M80 324h48l-6 18H86z" fill="#b9b3aa" />
          <path d="M128 330h52" strokeWidth={10} />
          <path d="M140 330h40" stroke="#583622" strokeWidth={6} />
        </g>
      )}

      {/* the espresso machine */}
      <g {...line}>
        <path d="M204 384V150q0-16 16-16h258q16 0 16 16v234z" fill="#c4553f" />
        <path d="M226 384V262h246v122z" fill="#3a2f2b" />
        <path d="M204 176h290v48H204z" fill="#e8dcc5" />
        <circle cx={246} cy={200} r={16} fill="#fbf6ec" />
        <path d="M246 200l8-9" strokeWidth={3} transform={`rotate(${pulling ? 70 : steaming ? 40 : -40} 246 200)`} />
        {range(3).map((i) => (
          <circle key={i} cx={292 + i * 26} cy={200} r={7} fill={i === 0 && pulling ? "#f3db8c" : i === 2 && steaming ? "#f3db8c" : "#8a7a6c"} strokeWidth={2} />
        ))}
        <text x={424} y={207} textAnchor="middle" stroke="none" fill="#3b2b22" style={{ fontFamily: "var(--k-font-hand), cursive", fontSize: 22, fontWeight: 700 }}>
          the good one
        </text>
        <path d="M214 134v-10h270v10" fill="#e8dcc5" />
        <path d="M300 224h60v16h-60z" fill="#b9b3aa" />
        {(past("grind") || now === "pull") && (
          <>
            <path d="M302 240h56l-5 16h-46z" fill="#8a7a6c" />
            <path d="M330 256v7" strokeWidth={7} />
            <path d="M306 248l-58 22" strokeWidth={12} />
            <path d="M300 250l-50 19" stroke="#583622" strokeWidth={7} />
          </>
        )}
        <path d={steaming ? "M440 224q4 60-10 88" : "M440 224q10 40 6 64"} stroke="#3b2b22" strokeWidth={9} fill="none" />
        <path d={steaming ? "M440 224q4 60-10 88" : "M440 224q10 40 6 64"} stroke="#cfcac1" strokeWidth={5} fill="none" />
        <path d="M238 384v-12h222v12z" fill="#8a7a6c" />
        {range(12).map((i) => (
          <path key={i} d={`M${250 + i * 18} 378h8`} strokeWidth={2} />
        ))}
      </g>

      {/* the jug */}
      {drink?.stages.includes("steam") && (now === "steam" || pouring || now === "pour" || (now === "serve" && drink.art)) && (
        <g transform={now === "steam" ? "translate(426 384)" : `translate(${cupX + 62 + swing * 26} ${top - 12}) rotate(${pouring || now === "serve" ? -52 : -12})`} {...line} className={cx(steaming && s.buzz)}>
          <path d="M-28 0l4-62 -8-10h58l-4 10 6 62z" fill="#cfcac1" />
          <path d="M28 -54c22 0 22 36 4 40" fill="none" strokeWidth={5} />
          <path d={`M-24 ${-34 - w.foam * 20}h50`} stroke="#fbf6ec" strokeWidth={4 + w.foam * 8} />
        </g>
      )}
      {steaming && range(4).map((i) => <path key={i} className={s.steam} style={{ animationDelay: `${i * 0.35}s` }} d={`M${404 + i * 16} 296c-6-8 6-12 0-22`} stroke="#fbf6ec" strokeWidth={5} fill="none" strokeLinecap="round" />)}

      {/* the bar */}
      <path d="M0 384h900v56H0z" fill="#9c6f47" {...line} />
      {range(9).map((i) => (
        <path key={i} d={`M${i * 108 + 14} 398h62M${i * 108 + 52} 418h52`} stroke="rgba(59,43,34,.25)" strokeWidth={2.4} strokeLinecap="round" />
      ))}
      {now === "serve" && !drink?.art && <ellipse cx={640} cy={386} rx={46} ry={6} fill="#33465b" stroke="#3b2b22" strokeWidth={2.4} />}

      {/* the cup itself */}
      {drink && (now !== "grind" || served) && (
        <g transform={`translate(${cupX} 384)`} {...line}>
          <clipPath id="cup">
            <path d={cold ? `M${-wide / 2} ${-tall}h${wide}l-6 ${tall}h${-wide + 12}z` : `M${-wide / 2} ${-tall}h${wide}c0 ${tall * 0.8}-10 ${tall}-20 ${tall}h${-wide + 40}c-10 0-20 -${tall * 0.2}-20 -${tall}z`} />
          </clipPath>
          {!cold && <path d={`M${wide / 2 - 2} ${-tall + 8}c22-4 22 26-4 26`} fill="none" strokeWidth={6} />}
          {!cold && <path d={`M${wide / 2 - 2} ${-tall + 8}c22-4 22 26-4 26`} fill="none" stroke="#fbf6ec" strokeWidth={2.4} />}
          <g clipPath="url(#cup)" stroke="none">
            <rect x={-60} y={-100} width={120} height={100} fill={cold ? "rgba(226,236,236,.85)" : "#fbf6ec"} />
            {cold && (
              <>
                <rect x={-60} y={-level * tall} width={120} height={100} fill={drink.id === "icedamericano" ? "#8a5b3c" : "#ecdcc4"} />
                <rect x={-60} y={-level * tall} width={120} height={Math.min(level * tall, 12 + w.shot * 0.45)} fill={COFFEE} opacity={0.85} />
                {range(w.ice).map((i) => (
                  <rect key={i} x={-23 + (i % 2) * 22} y={-19 - Math.floor(i / 2) * 18 - Math.max(0, level * tall - Math.ceil(w.ice / 2) * 18)} width={19} height={17} fill="rgba(251,246,236,.75)" stroke="#8fa8ad" strokeWidth={2} transform={`rotate(${(i * 23) % 17} ${-12 + (i % 2) * 22} ${-19 - Math.floor(i / 2) * 18})`} />
                ))}
              </>
            )}
          </g>
          <path d={cold ? `M${-wide / 2} ${-tall}h${wide}l-6 ${tall}h${-wide + 12}z` : `M${-wide / 2} ${-tall}h${wide}c0 ${tall * 0.8}-10 ${tall}-20 ${tall}h${-wide + 40}c-10 0-20 -${tall * 0.2}-20 -${tall}z`} fill="none" />
          {!cold && level > 0 && (
            <g className={w.fill > 1 ? s.spill : undefined}>
              {/* looking down on it a little, so you can see the top */}
              <ellipse cy={-tall} rx={wide / 2 - 2} ry={10} fill={w.fill > 0.05 ? WITH_MILK : COFFEE} />
              {drink.foam[0] > 0.5 && w.fill > 0.4 && <ellipse cy={-tall - 2} rx={wide / 2 - 5} ry={9} fill="#fbf3e4" stroke="none" />}
              {drink.art && (served || now === "serve") && (
                <g transform={`translate(0 ${-tall}) skewX(${(served ? settled : swing) * 38}) scale(1 .45)`}>
                  <path d="M0 13C-26 0-15-17 0-7 15-17 26 0 0 13z" fill="#fffaf0" stroke={drink.foam[0] > 0.5 ? "#8a5b3c" : "none"} strokeWidth={2} />
                </g>
              )}
              {w.fill > 1 && <path d={`M${-wide / 2} ${-tall + 4}q-10 30-6 ${tall - 6}M${wide / 2 - 6} ${-tall + 4}q8 20 4 ${tall - 8}`} stroke={WITH_MILK} strokeWidth={6} fill="none" />}
            </g>
          )}
        </g>
      )}
      {pulling && <path className={s.stream} d={`M325 264V${384 - Math.max(8, level * tall)}M335 264V${384 - Math.max(8, level * tall)}`} stroke={COFFEE} strokeWidth={4} strokeLinecap="round" />}
      {pouring && drink && (cold ? (
        <g {...line}>
          <path d={`M${cupX + 8} ${top - 30}V${384 - level * tall}`} stroke={drink.id === "icedamericano" ? "#a9c1c8" : "#fffaf0"} strokeWidth={8} />
          <path d={`M${cupX + 2} ${top - 40}l62-40 26 34-62 40z`} fill={drink.id === "icedamericano" ? "#cddbdc" : "#fbf6ec"} />
        </g>
      ) : (
        <path d={`M${cupX + 10} ${top - 22}V${top + 2}`} stroke="#fffaf0" strokeWidth={6} strokeLinecap="round" />
      ))}
    </svg>
  );
}

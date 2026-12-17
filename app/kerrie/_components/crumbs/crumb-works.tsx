"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import k from "../../kerrie.module.css";
import lb from "../logbook/logbook.module.css";
import c from "./crumbs.module.css";
import { SectionHeader } from "../section-header";
import { useToast } from "../providers";
import { useCollection, useData } from "../../_lib/store";
import { BLANK_META } from "../logbook/kit";
import { ACHIEVEMENTS, KIT, award, bake, buyKit, buyUpgrade, kitCost, kitRate, mondayOf, onOffer, parseBake, perSecond, perTap, say, sayRate, tap, whileAway, type BakeState } from "../../_lib/crumbs";
import { PEOPLE, PERSON_IDS, type BakeSave, type Person } from "../../_lib/types";
import { cx } from "../../_lib/util";
import { BigCookie, KitArt, Rosette, Timer } from "./art";

/** Saves are batched: taps only ever touch memory, and this is how often it's written down. */
const SAVE_EVERY = 10_000;
const RUSH = 3;
const RUSH_MS = 20_000;
const RING_MS = 12_000;
const nextRing = () => 70_000 + Math.random() * 80_000;

export function CrumbWorks() {
  const { me, status } = useData();
  return (
    <div className={cx(lb.page, c.page)}>
      <SectionHeader title="The crumb works" place="crumbs" meta="a game, not a rating" />
      <main id="main" className={cx(lb.wrap, c.wrap)}>
        {status === "ready" ? <Game key={me} me={me} /> : <p className={lb.empty}>Warming the oven…</p>}
      </main>
    </div>
  );
}

interface Bit {
  id: number;
  x: number;
  y: number;
  text?: string;
  dx: number;
  turn: number;
}

function Game({ me }: { me: Person }) {
  const { items, save } = useCollection("bakes");
  const toast = useToast();
  const row = items.find((b) => b.id === me);

  // The game lives in a ref; the page redraws from it ten times a second.
  const game = useRef<BakeState>();
  const [welcome, setWelcome] = useState("");
  if (!game.current) game.current = parseBake(row?.state ?? "", Date.now());
  const dirty = useRef(false);
  const rushUntil = useRef(0);
  const ringAt = useRef(0);
  const [, redraw] = useState(0);
  const draw = useCallback(() => redraw((n) => n + 1), []);
  const [bits, setBits] = useState<Bit[]>([]);
  const bitId = useRef(0);
  const [many, setMany] = useState(1);

  const set = useCallback(
    (next: BakeState) => {
      const { state, fresh } = award(next);
      game.current = state;
      dirty.current = true;
      for (const a of fresh) toast(a.reward ? `${a.name}! You've won ${a.reward}.` : `${a.name}.`);
    },
    [toast],
  );

  /* saving */
  const rowRef = useRef<BakeSave | undefined>(row);
  rowRef.current = row;
  const write = useCallback(() => {
    const s = game.current;
    if (!s || !dirty.current) return;
    dirty.current = false;
    const rec: BakeSave = { ...(rowRef.current ?? BLANK_META), id: me, total: Math.floor(s.total), week: s.week, weekTotal: Math.floor(s.weekTotal), state: JSON.stringify(s) };
    void save(rec).then((ok) => {
      if (!ok) dirty.current = true; // try again next time round
    });
  }, [me, save]);
  const writeRef = useRef(write);
  writeRef.current = write;

  /* the clock */
  useEffect(() => {
    const back = whileAway(game.current!, Date.now());
    if (back.baked >= 1) {
      set(back.state);
      setWelcome(`While you were out, the kitchen baked ${say(back.baked)}.`);
    } else game.current = back.state;
    ringAt.current = Date.now() + nextRing();

    const tick = window.setInterval(() => {
      const s = game.current!;
      const now = Date.now();
      const dt = (now - s.last) / 1000;
      if (dt > 60) {
        // the laptop was shut, or the tab was asleep
        set(whileAway(s, now).state);
      } else {
        const rate = perSecond(s) * (now < rushUntil.current ? RUSH : 1);
        if (rate > 0) set(bake(s, rate * Math.max(0, dt), now));
        else game.current = { ...s, last: now };
      }
      if (now > ringAt.current + RING_MS) ringAt.current = now + nextRing();
      if (!document.hidden) draw();
    }, 100);
    const saver = window.setInterval(() => writeRef.current(), SAVE_EVERY);
    const leave = () => writeRef.current();
    const hide = () => document.hidden && writeRef.current();
    window.addEventListener("pagehide", leave);
    document.addEventListener("visibilitychange", hide);
    return () => {
      window.clearInterval(tick);
      window.clearInterval(saver);
      window.removeEventListener("pagehide", leave);
      document.removeEventListener("visibilitychange", hide);
      writeRef.current();
    };
  }, [set, draw]);

  /* another tab or phone got further: carry on from there */
  useEffect(() => {
    if (row && row.total > Math.floor(game.current!.total) + 1) {
      game.current = parseBake(row.state, Date.now());
      dirty.current = false;
    }
  }, [row]);

  const s = game.current;
  const now = Date.now();
  const rush = now < rushUntil.current;
  const ringing = ringAt.current > 0 && now >= ringAt.current && now <= ringAt.current + RING_MS;

  const hit = (x: number, y: number) => {
    const boost = Date.now() < rushUntil.current ? RUSH : 1;
    const got = perTap(game.current!) * boost;
    set(tap(game.current!, Date.now(), boost));
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const add: Bit[] = [{ id: ++bitId.current, x, y, text: `+${sayRate(got)}`, dx: (Math.random() - 0.5) * 30, turn: 0 }];
      for (let i = 0; i < 4; i++) add.push({ id: ++bitId.current, x, y, dx: (Math.random() - 0.5) * 190, turn: Math.random() * 360 });
      setBits((b) => [...b.slice(-35), ...add]);
    }
    draw();
  };
  const onDown = (e: PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0) return;
    const r = e.currentTarget.getBoundingClientRect();
    hit(((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100);
  };
  const ding = () => {
    ringAt.current = Date.now() + nextRing();
    rushUntil.current = Date.now() + RUSH_MS;
    set({ ...game.current!, dings: game.current!.dings + 1 });
    toast("Caught it! Everything bakes three times as fast for 20 seconds.");
    draw();
  };
  const buy = (next: BakeState) => {
    if (next === game.current) return;
    set(next);
    draw();
  };

  const offers = onOffer(s);
  // Show what's owned, plus the next two things to aim for.
  const lastOwned = KIT.reduce((n, x, i) => ((s.owned[x.id] ?? 0) > 0 ? i : n), -1);
  const rate = perSecond(s);

  return (
    <div className={c.floor}>
      <section className={c.bench} aria-label="The cookie">
        <p className={c.count}>
          <strong data-testid="jar">{say(s.jar)}</strong>
          <span>cookies in the jar</span>
          <small>
            {sayRate(rate * (rush ? RUSH : 1))} a second, {sayRate(perTap(s) * (rush ? RUSH : 1))} a tap
          </small>
        </p>
        <div className={c.cookieWrap}>
          <button
            type="button"
            className={cx(c.cookie, rush && c.rush)}
            onPointerDown={onDown}
            onClick={(e) => e.detail === 0 && hit(50, 45)}
            onKeyDown={(e) => e.repeat && e.preventDefault()}
            aria-label="Bake a cookie"
          >
            <BigCookie bites={Math.min(3, Math.floor(s.clicks / 500))} />
          </button>
          {bits.map((b) => (
            <span
              key={b.id}
              className={b.text ? c.plus : c.bit}
              style={{ left: `${b.x}%`, top: `${b.y}%`, ["--dx" as string]: `${b.dx}px`, ["--turn" as string]: `${b.turn}deg` }}
              onAnimationEnd={() => setBits((x) => x.filter((y) => y.id !== b.id))}
              aria-hidden="true"
            >
              {b.text}
            </span>
          ))}
        </div>
        <div className={c.timerSpot}>
          {ringing ? (
            <button type="button" className={c.ringing} onClick={ding}>
              <Timer ringing />
              <span>Ding! Get the oven!</span>
            </button>
          ) : (
            <p className={c.idleTimer}>
              <Timer />
              <span aria-live="polite">{rush ? "Triple speed! Go go go." : welcome || "Listen out for the oven timer."}</span>
            </p>
          )}
        </div>
      </section>

      <section className={c.shop} aria-labelledby="cw-kit">
        <div className={c.shopHead}>
          <h2 id="cw-kit">the kitchen</h2>
          <div className={k.chips} role="group" aria-label="How many to buy">
            {[1, 10].map((n) => (
              <button key={n} type="button" className={k.chip} aria-pressed={many === n} onClick={() => setMany(n)}>
                {n === 1 ? "one at a time" : "by the ten"}
              </button>
            ))}
          </div>
        </div>
        <ul className={c.kit}>
          {KIT.map((x, i) => {
            const own = s.owned[x.id] ?? 0;
            if (i > lastOwned + 2) return null;
            const cost = kitCost(s, x, many);
            const known = own > 0 || s.total >= x.cost * 0.4 || i === 0;
            return (
              <li key={x.id}>
                <button type="button" className={c.kitBtn} disabled={s.jar < cost} onClick={() => buy(buyKit(game.current!, x.id, many))}>
                  <span className={cx(c.kitArt, !known && c.unknown)}>
                    <KitArt id={x.id} />
                  </span>
                  <span className={c.kitText}>
                    <b>{known ? x.name : "Something under a tea towel"}</b>
                    <small>{known ? x.blurb : "Keep baking and it'll turn up."}</small>
                    <span className={c.price}>
                      {say(cost)} cookies{known && ` · bakes ${sayRate(kitRate(s, x) * many)} a second`}
                    </span>
                  </span>
                  <span className={c.own} aria-label={`${own} owned`}>
                    {own || ""}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>

        <h2 className={c.h2}>pinned to the fridge</h2>
        {offers.length === 0 && <p className={c.none}>No bright ideas just now.</p>}
        <ul className={c.ideas}>
          {offers.slice(0, 6).map((u) => (
            <li key={u.id}>
              <button type="button" onClick={() => buy(buyUpgrade(game.current!, u.id))} disabled={s.jar < u.cost}>
                <b>{u.name}</b>
                <span>{u.blurb}</span>
                <em>{say(u.cost)} cookies</em>
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section className={c.scores} aria-labelledby="cw-board">
        <h2 id="cw-board">the scoreboard</h2>
        <div className={c.boards}>
          <Board title="this week" me={me} rows={PERSON_IDS.map((p) => ({ p, n: p === me ? (s.week === mondayOf(now) ? s.weekTotal : 0) : weekly(items.find((b) => b.id === p), now) }))} />
          <Board title="all time" me={me} rows={PERSON_IDS.map((p) => ({ p, n: p === me ? s.total : items.find((b) => b.id === p)?.total ?? 0 }))} />
        </div>
      </section>

      <section className={c.awards} aria-labelledby="cw-awards">
        <h2 id="cw-awards" className={c.h2}>
          rosettes <small>{s.got.length} of {ACHIEVEMENTS.length}</small>
        </h2>
        <ul>
          {ACHIEVEMENTS.map((a) => {
            const got = s.got.includes(a.id);
            return (
              <li key={a.id} className={cx(!got && c.notYet)}>
                <Rosette won={got} />
                <span>
                  <b>{a.name}</b>
                  <small>
                    {got ? "Won. " : ""}
                    {a.how}
                    {a.reward && ` Wins ${a.reward}.`}
                  </small>
                </span>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}

const weekly = (b: BakeSave | undefined, now: number) => (b && b.week === mondayOf(now) ? b.weekTotal : 0);

function Board({ title, rows, me }: { title: string; rows: { p: Person; n: number }[]; me: Person }) {
  const sorted = [...rows].sort((a, b) => b.n - a.n);
  return (
    <div className={c.board}>
      <h3>{title}</h3>
      <ol>
        {sorted.map(({ p, n }, i) => (
          <li key={p}>
            <span>
              {PEOPLE[p].name}
              {p === me && " (you)"}
            </span>
            <b>{n >= 1 ? say(n) : title === "this week" ? "nothing this week" : "hasn't baked yet"}</b>
            {i === 0 && n >= 1 && n > sorted[1].n && <em>winning</em>}
          </li>
        ))}
      </ol>
    </div>
  );
}

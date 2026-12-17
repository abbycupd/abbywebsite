"use client";

import { useRef, useState, type FormEvent, type PointerEvent } from "react";
import k from "../../kerrie.module.css";
import r from "../rooms/rooms.module.css";
import s from "./house.module.css";
import { Nothing, Section, line } from "../rooms/room";
import { useLedger } from "../rooms/use-ledger";
import { Dialog } from "../dialog";
import { PhotoView } from "../photo";
import { ScorePair } from "../logbook/kit";
import { useData } from "../../_lib/store";
import { linkHost, safeLink } from "../../_lib/links";
import { PEOPLE, WHOSE, type Food, type FoodKind, type Magnet, type Recipe } from "../../_lib/types";
import { clamp, cx, formatDay, hashString, newId } from "../../_lib/util";

const KINDS: { id: FoodKind; label: string }[] = [
  { id: "favourite", label: "a favourite" },
  { id: "snack", label: "a snack" },
  { id: "try", label: "to try" },
  { id: "takeaway", label: "a takeaway" },
  { id: "restaurant", label: "a restaurant" },
  { id: "shopping", label: "the shopping list" },
];
const POTS = ["#e8a98f", "#a9c1c8", "#f3db8c", "#b5c6a9", "#d8c8e1", "#fbf6ec"];

function MagnetArt({ m }: { m: Magnet }) {
  const c = m.colour;
  return (
    <svg viewBox="0 0 50 50" width={46} height={46} aria-hidden="true" {...line}>
      {m.shape === "heart" && <path d="M25 43C-6 22 12 2 25 14 38 2 56 22 25 43z" fill={c} />}
      {m.shape === "lemon" && <><path d="M6 27c4-14 26-18 34-5l5 1-4 6c-6 13-29 13-35-2z" fill={c} /><path d="M32 12c5-6 11-3 11-3s-3 8-10 6z" fill="#5d7859" /></>}
      {m.shape === "boat" && <><path d="M6 32h38l-7 11H13z" fill={c} /><path d="M25 32V6l14 22zM22 32V12L10 29z" fill="#fbf6ec" /></>}
      {m.shape === "bone" && <path d="M12 12c8-6 12 2 11 7l8 8c5-1 13 4 7 11 1 8-10 8-11 1l-11-11c-7 1-11-9-4-16z" fill={c} />}
    </svg>
  );
}

/** The fridge. Magnets and notes on the door; pull the handle and it opens. */
function Fridge({ foods, onFood }: { foods: Food[]; onFood: (f?: Partial<Food>) => void }) {
  const [open, setOpen] = useState(false);
  const door = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: string; moved: boolean; x: number; y: number } | null>(null);
  const [live, setLive] = useState<{ id: string; x: number; y: number } | null>(null);
  const magnets = useLedger<"magnets">("magnets", {
    prefix: "magnet-",
    blank: () => ({ id: "", text: "", shape: "note", colour: "#f3db8c", x: 20 + Math.random() * 55, y: 12 + Math.random() * 60 }),
    fields: [
      { key: "shape", kind: "choice", label: "what is it?", options: [{ id: "note", label: "a note" }, { id: "letter", label: "letters" }, { id: "heart", label: "a heart" }, { id: "lemon", label: "a lemon" }, { id: "boat", label: "a boat" }, { id: "bone", label: "a bone" }] },
      { key: "text", kind: "text", label: "what does it say?", max: 70, hint: "Notes and letters only." },
      { key: "colour", kind: "swatch", label: "colour", colours: ["#f3db8c", "#f1bcaa", "#bed4de", "#cadbb0", "#c4553f", "#33465b", "#d8a748"] },
    ],
    titles: ["Stick something on the fridge", "Change it"],
    saved: ["Stuck on.", "Changed."],
    gone: "It's behind the fridge now.",
    tidy: (d) => ((d.shape === "note" || d.shape === "letter") && !d.text.trim() ? "It doesn't say anything." : d),
  });

  const down = (e: PointerEvent, m: Magnet) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { id: m.id, moved: false, x: e.clientX, y: e.clientY };
  };
  const move = (e: PointerEvent) => {
    const d = drag.current;
    if (!d || !door.current) return;
    if (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 6) return;
    d.moved = true;
    const box = door.current.getBoundingClientRect();
    setLive({ id: d.id, x: clamp(((e.clientX - box.left) / box.width) * 100, 8, 88), y: clamp(((e.clientY - box.top) / box.height) * 100, 5, 94) });
  };
  const nudge = (m: Magnet, dx: number, dy: number) => void magnets.save({ ...m, x: clamp(m.x + dx, 8, 88), y: clamp(m.y + dy, 5, 94) });
  const up = (m: Magnet) => {
    const d = drag.current;
    drag.current = null;
    if (d?.moved && live) void magnets.save({ ...m, x: Math.round(live.x * 10) / 10, y: Math.round(live.y * 10) / 10 });
    else if (d) magnets.edit(m);
    setLive(null);
  };

  const shelf = (title: string, list: Food[], add: Partial<Food>) => (
    <div className={s.fridgeShelf}>
      <h3>
        {title}
        <button type="button" className={r.quiet} onClick={() => onFood(add)} aria-label={`Add to ${title}`}>
          add
        </button>
      </h3>
      <div>
        {list.map((f) => {
          const h = hashString(f.id);
          return (
            <button key={f.id} type="button" className={s.pot} data-pot={h % 3} style={{ background: POTS[h % POTS.length] }} onClick={() => onFood(f)}>
              {f.name}
              {f.notes && <small>{f.notes}</small>}
            </button>
          );
        })}
        {!list.length && <span className={s.bareShelf}>nothing here</span>}
      </div>
    </div>
  );
  const of = (kind: FoodKind, whose?: Food["whose"]) => foods.filter((f) => f.kind === kind && (!whose || f.whose === whose));

  return (
    <div className={s.fridgeSide}>
      <div className={cx(s.fridge, open && s.fridgeOpen)}>
        <div className={s.inside} inert={open ? undefined : true}>
          {shelf(`${PEOPLE.abby.name}'s favourites`, of("favourite", "abby"), { kind: "favourite", whose: "abby" })}
          {shelf(`${PEOPLE.kerrie.name}'s favourites`, of("favourite", "kerrie"), { kind: "favourite", whose: "kerrie" })}
          {shelf("Ours", of("favourite", "both"), { kind: "favourite", whose: "both" })}
          {shelf("Snacks", of("snack"), { kind: "snack", whose: "both" })}
          {shelf("To try", of("try"), { kind: "try", whose: "both" })}
        </div>
        <div className={s.door} ref={door} inert={open ? true : undefined}>
          <span className={s.badge}>brrr</span>
          {magnets.items.map((m) => {
            const at = live?.id === m.id ? live : m;
            return (
              <button
                key={m.id}
                type="button"
                className={s.magnet}
                data-shape={m.shape}
                style={{ left: `${at.x}%`, top: `${at.y}%`, ...(m.shape === "note" ? { background: m.colour } : {}), rotate: `${(hashString(m.id) % 9) - 4}deg` }}
                aria-label={`${m.text || `a ${m.shape}`}. Press to change it, arrow keys to move it`}
                onPointerDown={(e) => down(e, m)}
                onPointerMove={move}
                onPointerUp={() => up(m)}
                onPointerCancel={() => ((drag.current = null), setLive(null))}
                onKeyDown={(e) => {
                  const by = ({ ArrowLeft: [-3, 0], ArrowRight: [3, 0], ArrowUp: [0, -2], ArrowDown: [0, 2] } as Record<string, [number, number]>)[e.key];
                  if (by) {
                    e.preventDefault();
                    nudge(m, ...by);
                  } else if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    magnets.edit(m);
                  }
                }}
              >
                {m.shape === "note" ? (
                  <span>{m.text}</span>
                ) : m.shape === "letter" ? (
                  <span className={s.letters}>
                    {Array.from(m.text).map((ch, i) => (
                      <i key={i} style={{ color: ["#c4553f", "#33465b", "#3f7a4f", "#c98a1f"][(i + m.text.length) % 4], rotate: `${((i * 37) % 13) - 6}deg` }}>
                        {ch}
                      </i>
                    ))}
                  </span>
                ) : (
                  <MagnetArt m={m} />
                )}
              </button>
            );
          })}
        </div>
        <button type="button" className={s.handle} aria-expanded={open} onClick={() => setOpen(!open)}>
          <span>{open ? "shut the door" : "open the fridge"}</span>
        </button>
      </div>
      <button type="button" className={k.btn} onClick={() => (setOpen(false), magnets.edit())}>
        stick something on
      </button>
      {magnets.ui}
    </div>
  );
}

function Shopping({ foods, onFood }: { foods: Food[]; onFood: (f: Food) => void }) {
  const { me, save, remove } = useData();
  const [text, setText] = useState("");
  const list = foods.filter((f) => f.kind === "shopping").sort((a, b) => Number(a.done) - Number(b.done) || a.createdAt.localeCompare(b.createdAt));
  const add = async (e: FormEvent) => {
    e.preventDefault();
    const name = text.trim();
    if (!name) return;
    setText("");
    await save("foods", { id: newId("food-"), name, kind: "shopping", whose: "both", order: "", notes: "", done: false, createdAt: "", updatedAt: "", createdBy: me, updatedBy: me });
  };
  const done = list.filter((f) => f.done);
  return (
    <div className={s.pad}>
      <h2>Shopping</h2>
      <ul>
        {list.map((f) => (
          <li key={f.id}>
            <label>
              <input type="checkbox" checked={f.done} onChange={() => void save("foods", { ...f, done: !f.done })} />
              <span>{f.name}</span>
            </label>
            <button type="button" className={r.quiet} aria-label={`Edit ${f.name}`} onClick={() => onFood(f)}>
              edit
            </button>
          </li>
        ))}
      </ul>
      <form onSubmit={add}>
        <input aria-label="Add to the shopping list" placeholder="we need…" value={text} onChange={(e) => setText(e.target.value)} maxLength={80} />
        <button type="submit" className={k.btn}>
          add
        </button>
      </form>
      {done.length > 0 && (
        <button type="button" className={r.quiet} onClick={() => done.forEach((f) => void remove("foods", f.id))}>
          tear off the ticked ones
        </button>
      )}
    </div>
  );
}

export function Kitchen() {
  const { me } = useData();
  const [read, setRead] = useState("");
  const foods = useLedger<"foods">("foods", {
    prefix: "food-",
    blank: () => ({ id: "", name: "", kind: "favourite", whose: me, order: "", notes: "", done: false }),
    fields: [
      { key: "name", kind: "text", label: "what is it?", required: true, max: 80 },
      { key: "kind", kind: "select", label: "where does it go?", options: KINDS },
      { key: "whose", kind: "choice", label: "whose?", options: WHOSE },
      { key: "order", kind: "text", label: "the usual order, if it's a takeaway or a restaurant", max: 200 },
      { key: "notes", kind: "text", label: "notes", max: 160 },
    ],
    titles: ["Put something away", "Change it"],
    saved: ["Put away.", "Changed."],
    gone: "Eaten.",
  });
  const recipes = useLedger<"recipes">("recipes", {
    prefix: "recipe-",
    blank: () => ({ id: "", title: "", status: "want", ingredients: "", method: "", url: "", lastMade: "", notes: "", photos: [], scoreAbby: null, scoreKerrie: null }),
    fields: [
      { key: "title", kind: "text", label: "what is it?", required: true, max: 80 },
      { key: "status", kind: "choice", label: "have we made it?", options: [{ id: "made", label: "made it" }, { id: "want", label: "want to" }] },
      { key: "ingredients", kind: "textarea", label: "ingredients, one to a line", max: 2000 },
      { key: "method", kind: "textarea", label: "what to do", max: 5000 },
      { key: "url", kind: "text", label: "where it's from", max: 400, placeholder: "https://" },
      { key: "lastMade", kind: "date", label: "last made" },
      { kind: "scores" },
      { key: "notes", kind: "textarea", label: "notes for next time" },
      { kind: "photos", max: 4 },
    ],
    titles: ["A new recipe card", "Change the card"],
    saved: ["In the box.", "Changed."],
  });
  const menus = (kind: "takeaway" | "restaurant", title: string, none: string) => {
    const list = foods.items.filter((f) => f.kind === kind);
    return (
      <div className={s.menus}>
        <h3>
          {title}
          <button type="button" className={r.quiet} onClick={() => foods.edit({ kind, whose: "both" })}>
            add
          </button>
        </h3>
        {list.map((f) => (
          <button key={f.id} type="button" onClick={() => foods.edit(f)}>
            <strong>{f.name}</strong>
            {f.order && <span>the usual: {f.order}</span>}
            {f.notes && <small>{f.notes}</small>}
          </button>
        ))}
        {!list.length && <p className={r.none}>{none}</p>}
      </div>
    );
  };
  const card = (x: Recipe) => (
    <li key={x.id}>
      <button type="button" onClick={() => setRead(x.id)}>
        <strong>{x.title}</strong>
        <span>{x.ingredients.split("\n").filter(Boolean).slice(0, 5).join(", ") || x.notes || linkHost(x.url)}</span>
        {x.status === "made" && <ScorePair a={x.scoreAbby} b={x.scoreKerrie} />}
      </button>
    </li>
  );
  const open = recipes.items.find((x) => x.id === read);
  const made = recipes.items.filter((x) => x.status === "made");
  const want = recipes.items.filter((x) => x.status === "want");
  return (
    <>
      <div className={s.kitchen}>
        <Fridge foods={foods.items} onFood={foods.edit} />
        <div className={s.counter}>
          <Shopping foods={foods.items} onFood={foods.edit} />
          {menus("takeaway", "Takeaway menus", "No menus in the drawer.")}
          {menus("restaurant", "Places to eat", "None written down.")}
        </div>
      </div>
      <Section
        title="The recipe box"
        action={
          <button type="button" className={`${k.btn} ${k.btnPrimary}`} onClick={() => recipes.edit()}>
            add a recipe
          </button>
        }
      >
        <h3 className={s.divider}>Made it</h3>
        {made.length ? <ul className={s.cards}>{made.map(card)}</ul> : <Nothing>Nothing made yet.</Nothing>}
        <h3 className={s.divider}>Want to make</h3>
        {want.length ? <ul className={s.cards}>{want.map(card)}</ul> : <Nothing>No cravings written down.</Nothing>}
      </Section>
      <Dialog open={!!open} onClose={() => setRead("")} title={open?.title ?? ""} wide>
        {open && (
          <div className={s.recipe}>
            {open.ingredients && (
              <ul>
                {open.ingredients.split("\n").filter((l) => l.trim()).map((l, i) => (
                  <li key={i}>{l}</li>
                ))}
              </ul>
            )}
            {open.method && <p>{open.method}</p>}
            {open.notes && <p className={s.next}>{open.notes}</p>}
            {open.photos.length > 0 && <div className={r.prints}>{open.photos.map((p) => <PhotoView key={p.id} photo={p} className={r.print} />)}</div>}
            <p>
              {open.lastMade && `Last made ${formatDay(open.lastMade)}. `}
              {safeLink(open.url) && (
                <a href={safeLink(open.url)} target="_blank" rel="noopener noreferrer">
                  {linkHost(open.url)}
                </a>
              )}
            </p>
            <div className={k.dialogActions}>
              <span className={k.spacer} />
              <button type="button" className={`${k.btn} ${k.btnPrimary}`} onClick={() => (setRead(""), recipes.edit(open))}>
                edit the card
              </button>
            </div>
          </div>
        )}
      </Dialog>
      {foods.ui}
      {recipes.ui}
    </>
  );
}

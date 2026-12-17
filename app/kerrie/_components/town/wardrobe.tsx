"use client";

import { useEffect, useMemo, useState } from "react";
import k from "../../kerrie.module.css";
import s from "./realville.module.css";
import { Dialog } from "../dialog";
import { useToast } from "../providers";
import { Portrait, type Look } from "./people";
import { dyesOf, useSheet, type Dyes } from "../../_lib/art";
import { useData } from "../../_lib/store";
import { BLANK_META } from "../logbook/kit";
import { parseBake } from "../../_lib/crumbs";
import { DEFAULT_OUTFITS } from "../../_lib/data/demo-data";
import { PEOPLE, PERSON_IDS, type Outfit, type Person } from "../../_lib/types";

/** What each of us is wearing: the saved outfit, or the one we arrived in. */
export function lookOf(outfits: Outfit[], who: Person): Look {
  return { ...DEFAULT_OUTFITS[who], ...outfits.find((o) => o.id === who) };
}

/** Both of us as we look today, drawn from our own artwork when there is some. */
export function useLooks(): Record<Person, Look> {
  const { data } = useData();
  const art = (p: Person) => data.artwork.find((a) => a.id === p && a.sheet === "person");
  const worn = (p: Person) => dyesOf(data.outfits.find((o) => o.id === p));
  const abby = useSheet(art("abby"), worn("abby"));
  const kerrie = useSheet(art("kerrie"), worn("kerrie"));
  return useMemo(() => ({ abby: dressed(data.outfits, "abby", abby), kerrie: dressed(data.outfits, "kerrie", kerrie) }), [data.outfits, abby, kerrie]);
}
/** A drawing already has a hat-free head and its own clothes, so only what was chosen goes on top. */
function dressed(outfits: Outfit[], who: Person, sheet: string): Look {
  const look = lookOf(outfits, who);
  if (!sheet) return look;
  return { ...look, sheet, ...(outfits.some((o) => o.id === who) ? {} : { hat: "none", extra: "none" }) };
}

const SKIN = ["#f8dcc6", "#f1cdb0", "#dba982", "#b67d56", "#8a5a3c", "#5f3d2a"];
const HAIR = ["#e0bd78", "#b5713f", "#7a4a2c", "#3a2a24", "#8f3f2b", "#b9b3aa", "#d9799e"];
const CLOTH = ["#2f5a4e", "#a9553f", "#d8a748", "#33465b", "#6b4a7a", "#d9799e", "#7fa3a0", "#f6ecd8", "#2b2a2c"];

const CHOICES = {
  hair: [["long", "long"], ["bob", "a bob"], ["bun", "up in a bun"], ["short", "short"]],
  top: [["jumper", "jumper"], ["stripes", "stripes"], ["coat", "big coat"], ["dungarees", "dungarees"]],
  hat: [["none", "no hat"], ["beanie", "bobble hat"], ["bucket", "bucket hat"], ["baker", "baker's hat"]],
  extra: [["none", "nothing"], ["scarf", "scarf"], ["tote", "tote bag"], ["headphones", "headphones"], ["glasses", "glasses"], ["apron", "apron"]],
} as const;

function Swatches({ label, name, value, colours, onPick }: { label: string; name: string; value: string; colours: string[]; onPick: (c: string) => void }) {
  return (
    <fieldset className={s.wardSet}>
      <legend>{label}</legend>
      <div className={k.swatches}>
        {colours.map((c, i) => (
          <label key={c} className={k.swatch}>
            <input type="radio" name={name} checked={value === c} onChange={() => onPick(c)} aria-label={c ? `${label} ${i + 1}` : `${label}, as drawn`} />
            <span className={c ? undefined : s.asDrawn} style={{ background: c || undefined }} />
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function Wardrobe({ open, start, onClose }: { open: boolean; start: Person; onClose: () => void }) {
  const { data, save, me, repo } = useData();
  const toast = useToast();
  // Signed in, you dress yourself. In the prototype either can be dressed.
  const mine = repo?.source.kind === "supabase" ? [me] : PERSON_IDS;
  const [who, setWho] = useState<Person>(start);
  const [d, setD] = useState<Look>(() => lookOf(data.outfits, start));
  const [dyes, setDyes] = useState<Dyes>(() => dyesOf(data.outfits.find((o) => o.id === start)));
  const art = data.artwork.find((a) => a.id === who && a.sheet === "person");
  const sheet = useSheet(art, dyes);
  const seen = art && sheet ? { ...d, sheet } : d;
  const putOn = (p: Person) => {
    setWho(p);
    setD(dressed(data.outfits, p, data.artwork.some((a) => a.id === p) ? "drawn" : ""));
    setDyes(dyesOf(data.outfits.find((o) => o.id === p)));
  };
  useEffect(() => {
    if (!open) return;
    const p = mine.includes(start) ? start : me;
    putOn(p);
    // only when it opens, so typing elsewhere doesn't undo choices
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const won = new Set(data.bakes.flatMap((b) => parseBake(b.state, Date.now()).got));
  const locked: Partial<Record<string, string>> = {
    ...(won.has("hat") ? {} : { baker: "bake 1,000 at the crumb works" }),
    ...(won.has("wrist") ? {} : { apron: "tap 500 times at the crumb works" }),
  };
  const set = <K extends keyof Look>(key: K, v: Look[K]) => setD((x) => ({ ...x, [key]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const existing = data.outfits.find((o) => o.id === who);
    const { skin, hair, hairColour, top, topColour, legColour, shoeColour, hat, hatColour, extra } = d;
    if (await save("outfits", { ...(existing ?? BLANK_META), id: who, skin, hair, hairColour, top, topColour, legColour, shoeColour, hat, hatColour, extra, dyeTop: dyes.top, dyeLegs: dyes.legs, dyeShoes: dyes.shoes, dyeKnit: dyes.knit } as Outfit)) {
      toast(`${PEOPLE[who].name} looks great.`);
      onClose();
    }
  };

  const pick = <K extends keyof typeof CHOICES>(key: K, label: string, not: string[] = []) => (
    <fieldset className={s.wardSet}>
      <legend>{label}</legend>
      <div className={s.wardPick}>
        {CHOICES[key].filter(([id]) => !not.includes(id)).map(([id, text]) => (
          <label key={id} title={locked[id]}>
            <input type="radio" name={`w-${key}`} checked={d[key] === id} disabled={!!locked[id] && d[key] !== id} onChange={() => set(key, id as Look[K])} />
            <span>{text}</span>
            {locked[id] && <small>{locked[id]}</small>}
          </label>
        ))}
      </div>
    </fieldset>
  );

  return (
    <Dialog open={open} onClose={onClose} title="The wardrobe" wide>
      <form className={s.ward} onSubmit={submit}>
        <div className={s.wardMirror}>
          <div className={s.wardGlass}>
            <Portrait look={seen} size={210} whole />
            <Portrait look={seen} view="side" size={130} whole />
            <Portrait look={seen} view="back" size={130} whole />
          </div>
          {mine.length > 1 && (
            <div className={k.segmented} role="radiogroup" aria-label="Who are we dressing?">
              {mine.map((p) => (
                <label key={p}>
                  <input
                    type="radio"
                    name="w-who"
                    checked={who === p}
                    onChange={() => {
                      putOn(p);
                    }}
                  />
                  <span>{PEOPLE[p].name}</span>
                </label>
              ))}
            </div>
          )}
        </div>
        <div className={s.wardRail}>
          {art ? (
            <>
              {(
                [
                  ["top", who === "kerrie" ? "jacket" : "coat"],
                  ["knit", who === "kerrie" ? "scarf" : "cardigan"],
                  ["legs", "trousers"],
                  ["shoes", "shoes"],
                ] as const
              ).map(([key, label]) => (
                <Swatches key={key} label={label} name={`w-d-${key}`} value={dyes[key]} colours={["", ...CLOTH]} onPick={(c) => setDyes((x) => ({ ...x, [key]: c }))} />
              ))}
              {pick("hat", "on top")}
              {d.hat !== "none" && <Swatches label="hat colour" name="w-hc" value={d.hatColour} colours={CLOTH} onPick={(c) => set("hatColour", c)} />}
              {pick("extra", "and", ["scarf", "apron"])}
            </>
          ) : (
            <>
          {pick("top", "wearing")}
          <Swatches label="in this colour" name="w-tc" value={d.topColour} colours={CLOTH} onPick={(c) => set("topColour", c)} />
          <Swatches label="with these on the bottom" name="w-lc" value={d.legColour} colours={CLOTH} onPick={(c) => set("legColour", c)} />
          <Swatches label="shoes" name="w-sc" value={d.shoeColour} colours={CLOTH} onPick={(c) => set("shoeColour", c)} />
          {pick("hat", "on top")}
          {d.hat !== "none" && <Swatches label="hat colour" name="w-hc" value={d.hatColour} colours={CLOTH} onPick={(c) => set("hatColour", c)} />}
          {pick("extra", "and")}
          {pick("hair", "hair")}
          <Swatches label="hair colour" name="w-hair" value={d.hairColour} colours={HAIR} onPick={(c) => set("hairColour", c)} />
          <Swatches label="skin" name="w-skin" value={d.skin} colours={SKIN} onPick={(c) => set("skin", c)} />
            </>
          )}
        </div>
        <div className={k.dialogActions}>
          <span className={k.spacer} />
          <button type="button" className={k.btn} onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className={`${k.btn} ${k.btnPrimary}`}>
            Wear this
          </button>
        </div>
      </form>
    </Dialog>
  );
}

"use client";

import { useMemo, useState } from "react";
import k from "../../kerrie.module.css";
import lb from "../logbook/logbook.module.css";
import ck from "./cookies.module.css";
import { SectionHeader } from "../section-header";
import { useToast } from "../providers";
import { PlusIcon } from "../icons";
import { BLANK_META, RecordEditor, YumMeter, type FieldSpec } from "../logbook/kit";
import { useCollection } from "../../_lib/store";
import { useEstablishments } from "../../_lib/use-establishments";
import { PEOPLE, type Cookie } from "../../_lib/types";
import { cx, formatDay, hashString, newId, plural, seeded, todayIso } from "../../_lib/util";

type Draft = Omit<Cookie, "createdAt" | "updatedAt" | "createdBy" | "updatedBy">;

const blank = (): Draft => ({ id: "", bakery: "", cookieType: "", price: null, date: todayIso(), scoreAbby: null, scoreKerrie: null, yum: 0, comments: "", photos: [] });

/** Our combined mark out of 10: the average of whichever of us has scored it. */
export function average(c: Pick<Cookie, "scoreAbby" | "scoreKerrie">): number | null {
  const marks = [c.scoreAbby, c.scoreKerrie].filter((m): m is number => m !== null);
  return marks.length ? marks.reduce((a, b) => a + b, 0) / marks.length : null;
}
const avgText = (c: Cookie) => {
  const a = average(c);
  return a === null ? "–" : a % 1 ? a.toFixed(1) : String(a);
};
const rank = (c: Cookie) => average(c) ?? -1;

/* ───────────────────────── a cookie, drawn from its name ───────────────────────── */

const DOUGH: [RegExp, string, string][] = [
  [/red velvet/i, "#a8443a", "#7d2e28"],
  [/double|triple|dark|cocoa|brownie|chocolate chocolate/i, "#5a3a2a", "#3e271c"],
  [/pistachio|matcha/i, "#a7b77a", "#7c8b52"],
  [/oat/i, "#c9a36a", "#a07d48"],
  [/ginger|treacle|molasses/i, "#b0743a", "#8a5527"],
  [/biscoff|caramel|brown butter|toffee/i, "#c58b4a", "#9b6630"],
  [/lemon|sugar|shortbread|vanilla/i, "#e9cf8f", "#c9aa62"],
];

function dough(type: string) {
  for (const [re, a, b] of DOUGH) if (re.test(type)) return { fill: a, edge: b };
  return { fill: "#d6a24a", edge: "#a1762a" };
}

function chipColour(type: string) {
  if (/white/i.test(type)) return "#f6ecd8";
  if (/raspberry|cherry|cranberry/i.test(type)) return "#c4553f";
  if (/raisin/i.test(type)) return "#4a2e3a";
  if (/pistachio/i.test(type) && !/choc/i.test(type)) return "#5d7859";
  return "#3b2b22";
}

export function CookieArt({ cookie, size = 96, bitten = false }: { cookie: Pick<Cookie, "id" | "cookieType">; size?: number; bitten?: boolean }) {
  const rand = seeded(hashString(cookie.id + cookie.cookieType));
  const { fill, edge } = dough(cookie.cookieType);
  const chips = chipColour(cookie.cookieType);
  const pts = Array.from({ length: 14 }, (_, i) => {
    const a = (i / 14) * Math.PI * 2;
    const r = 40 + (rand() - 0.5) * 5;
    return [50 + Math.cos(a) * r, 50 + Math.sin(a) * r];
  });
  const d = `M${pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}Z`;
  const id = `ck-${hashString(cookie.id)}`;
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true" className={ck.cookieArt}>
      <defs>
        <mask id={id}>
          <rect width={100} height={100} fill="#fff" />
          {bitten && <circle cx={86} cy={20} r={16} fill="#000" />}
          {bitten && <circle cx={74} cy={10} r={10} fill="#000" />}
        </mask>
      </defs>
      <g mask={`url(#${id})`}>
        <path d={d} fill={edge} transform="translate(2 4)" opacity={0.5} />
        <path d={d} fill={fill} stroke="#3b2b22" strokeWidth={3} strokeLinejoin="round" />
        <path d={`M30 70c10 8 26 10 40 2`} stroke={edge} strokeWidth={3} fill="none" strokeLinecap="round" />
        <path d={`M28 34c6-6 12-8 18-8`} stroke="rgba(255,255,255,.35)" strokeWidth={3} fill="none" strokeLinecap="round" />
        {Array.from({ length: 7 + Math.floor(rand() * 4) }, (_, i) => {
          const a = rand() * Math.PI * 2;
          const r = rand() * 28;
          return <path key={i} d={`M${50 + Math.cos(a) * r} ${50 + Math.sin(a) * r}l4-1 1 4-4 2-3-3z`} fill={chips} stroke="#3b2b22" strokeWidth={1} strokeLinejoin="round" />;
        })}
      </g>
    </svg>
  );
}

/* ───────────────────────── the club ───────────────────────── */

export function CookieClub() {
  const { items, save, remove } = useCollection("cookies");
  const { items: places } = useEstablishments();
  const toast = useToast();
  const [editing, setEditing] = useState<Draft | null>(null);

  const ranked = useMemo(
    () => [...items].sort((a, b) => rank(b) - rank(a) || b.yum - a.yum || b.date.localeCompare(a.date)),
    [items],
  );
  // anywhere we've bought a cookie before, plus every café and bakery we know
  const bakeries = useMemo(() => Array.from(new Set([...items.map((c) => c.bakery), ...places.map((p) => p.name)].filter(Boolean))).sort(), [items, places]);

  const stats = useMemo(() => {
    const rated = items.filter((c) => c.scoreAbby !== null && c.scoreKerrie !== null);
    if (!rated.length) return null;
    const avgA = rated.reduce((s, c) => s + (c.scoreAbby ?? 0), 0) / rated.length;
    const avgK = rated.reduce((s, c) => s + (c.scoreKerrie ?? 0), 0) / rated.length;
    const priced = rated.filter((c) => c.price);
    const value = priced.sort((a, b) => rank(b) / (b.price ?? 1) - rank(a) / (a.price ?? 1))[0];
    const argue = [...rated].sort((a, b) => Math.abs((b.scoreAbby ?? 0) - (b.scoreKerrie ?? 0)) - Math.abs((a.scoreAbby ?? 0) - (a.scoreKerrie ?? 0)))[0];
    return { avgA, avgK, value, argue, spent: items.reduce((s, c) => s + (c.price ?? 0), 0) };
  }, [items]);

  const fields: FieldSpec[] = [
    { kind: "row", fields: [
      { key: "cookieType", kind: "text", label: "what kind of cookie?", required: true, placeholder: "Brown butter choc chunk" },
      { key: "bakery", kind: "text", label: "bought where?", required: true, placeholder: "Flour & Fiddle", suggest: bakeries },
    ] },
    { kind: "row", fields: [
      { key: "date", kind: "date", label: "eaten on (blank if we can't remember)" },
      { key: "price", kind: "number", label: "price (£), if we noted it", step: 0.05, placeholder: "3.20" },
    ] },
    { kind: "scores" },
    { kind: "yum" },
    { key: "comments", kind: "textarea", label: "comments (optional)", placeholder: "Gooey in the middle, crisp edge. A perfect object." },
    { kind: "photos", max: 2 },
  ];

  const onSave = async (d: Draft) => {
    const existing = d.id ? items.find((x) => x.id === d.id) : undefined;
    const rec = { ...(existing ?? BLANK_META), ...d, id: d.id || newId("ck-") } as Cookie;
    if (await save(rec)) {
      setEditing(null);
      toast(existing ? "Saved." : "Entered into the league.");
    }
  };
  const onDelete = async () => {
    const rec = items.find((x) => x.id === editing?.id);
    if (rec && (await remove(rec.id))) {
      setEditing(null);
      toast("Crumbs.", { label: "Undo", onAction: () => void save(rec) });
    }
  };

  const podium = ranked.slice(0, 3);
  const order = [1, 0, 2].filter((i) => podium[i]);

  return (
    <div className={cx(lb.page, ck.page)}>
      <SectionHeader title="the cookie club" place="cookies" meta={plural(items.length, "cookie")} />
      <div className={lb.toolbar}>
        <span className={ck.motto}>members only · crumbs welcome</span>
        <span className={k.spacer} />
        <button type="button" className={`${k.btn} ${k.btnPrimary}`} onClick={() => setEditing(blank())}>
          <PlusIcon size={18} /> rate a cookie
        </button>
      </div>

      <main id="main" className={lb.wrap}>
        {podium.length > 0 && (
          <section className={ck.podium} aria-label="Top three">
            {order.map((i) => {
              const c = podium[i];
              return (
                <button type="button" key={c.id} className={cx(ck.stand, ck[`place${i + 1}`])} onClick={() => setEditing(c)} aria-label={`Number ${i + 1}: ${c.cookieType} from ${c.bakery}, ${avgText(c)} out of 10`}>
                  <span className={ck.rosette} aria-hidden="true">
                    {i + 1}
                  </span>
                  <CookieArt cookie={c} size={i === 0 ? 150 : 118} bitten={i !== 0} />
                  <span className={ck.plate} aria-hidden="true" />
                  <span className={ck.standName}>{c.cookieType}</span>
                  <span className={ck.standFrom}>{c.bakery}</span>
                  <span className={ck.standScore}>{avgText(c)}/10</span>
                </button>
              );
            })}
          </section>
        )}

        <section className={ck.league} aria-labelledby="ck-league">
          <h2 id="ck-league" className={ck.leagueTitle}>
            the league table
          </h2>
          {ranked.length === 0 && <p className={lb.empty}>No cookies rated yet. This is a crisis.</p>}
          <ol className={ck.rows}>
            {ranked.map((c, i) => (
              <li key={c.id}>
                <button type="button" className={ck.row} onClick={() => setEditing(c)}>
                  <span className={ck.rank}>{i + 1}</span>
                  <CookieArt cookie={c} size={52} />
                  <span className={ck.what}>
                    <span className={ck.type}>{c.cookieType}</span>
                    <span className={ck.from}>
                      {c.bakery}
                      {c.date ? ` · ${formatDay(c.date, { short: true })}` : ""}
                      {c.price ? ` · £${c.price.toFixed(2)}` : ""}
                    </span>
                    {c.comments && <span className={ck.note}>{c.comments}</span>}
                  </span>
                  <span className={ck.marks}>
                    <span className={ck.mark}>
                      <small>{PEOPLE.abby.name}</small>
                      {c.scoreAbby ?? "–"}
                    </span>
                    <span className={ck.mark}>
                      <small>{PEOPLE.kerrie.name}</small>
                      {c.scoreKerrie ?? "–"}
                    </span>
                    <span className={cx(ck.mark, ck.markTotal)}>
                      <small>average</small>
                      {avgText(c)}
                    </span>
                  </span>
                  <YumMeter value={c.yum} size="sm" />
                </button>
              </li>
            ))}
          </ol>
        </section>

        {stats && (
          <aside className={ck.minutes} aria-label="Club minutes">
            <h2 className={ck.minutesTitle}>minutes of the last meeting</h2>
            <ul>
              <li>
                Average marks: {PEOPLE.abby.name} {stats.avgA.toFixed(1)}, {PEOPLE.kerrie.name} {stats.avgK.toFixed(1)}.{" "}
                {Math.abs(stats.avgA - stats.avgK) < 0.3 ? "Suspiciously aligned." : `${stats.avgA > stats.avgK ? PEOPLE.abby.name : PEOPLE.kerrie.name} is the soft touch.`}
              </li>
              {stats.value && (
                <li>
                  Best value: {stats.value.cookieType}, at {(rank(stats.value) / (stats.value.price ?? 1)).toFixed(1)} points per pound.
                </li>
              )}
              {stats.argue && Math.abs((stats.argue.scoreAbby ?? 0) - (stats.argue.scoreKerrie ?? 0)) >= 2 && (
                <li>
                  Unresolved dispute: {stats.argue.cookieType} ({stats.argue.scoreAbby} vs {stats.argue.scoreKerrie}).
                </li>
              )}
              {stats.spent > 0 && <li>Total spent on research: £{stats.spent.toFixed(2)}. Worth it.</li>}
            </ul>
          </aside>
        )}
      </main>

      <RecordEditor<Draft>
        open={!!editing}
        title={editing?.id ? "Edit this cookie" : "Rate a cookie"}
        initial={editing ?? blank()}
        fields={fields}
        submitLabel={editing?.id ? "Save" : "Enter it"}
        deleteLabel="Eat the evidence"
        onSave={onSave}
        onDelete={editing?.id ? () => void onDelete() : undefined}
        onClose={() => setEditing(null)}
      />
    </div>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import k from "../../kerrie.module.css";
import g from "./gazette.module.css";
import { SectionHeader } from "../section-header";
import { useData } from "../../_lib/store";
import { readCounter, useLexicon } from "../../_lib/lexicon";
import { gatherStories, type Story } from "../../_lib/gazette";
import { cx, formatDay, hashString, monthLabel, nextAnniversary, parseDay, plural, seeded, todayIso } from "../../_lib/util";

const WEATHER = [
  "Grey, then greyer, then unexpectedly lovely at four.",
  "Drizzle, with sunny spells near the bakery.",
  "Bright and blowy. Hold on to your hat and your scone.",
  "Soft rain. Ideal for staying in a café much too long.",
  "Mild. Suspiciously mild. Bring a coat anyway.",
  "Clear skies. Good evening for a walk up the hill.",
];


export function Gazette() {
  const { data } = useData();
  const lex = useLexicon();
  const router = useRouter();
  const all = useMemo(() => gatherStories(data, lex), [data, lex]);
  const editions = useMemo(() => Array.from(new Set(all.map((s) => s.date.slice(0, 7)))), [all]);
  const [edition, setEdition] = useState<string>("latest");
  const [counts, setCounts] = useState({ pats: 0, sightings: 0 });
  useEffect(() => setCounts({ pats: readCounter("pats"), sightings: readCounter("sightings") }), []);

  const stories = edition === "latest" ? all : all.filter((s) => s.date.startsWith(edition));
  const [lead, ...rest] = stories;
  const second = rest.slice(0, 3);
  const briefs = rest.slice(3, 12);

  const today = todayIso();
  const todayDate = parseDay(today)!;
  const rand = seeded(hashString(today));
  const weather = WEATHER[Math.floor(rand() * WEATHER.length)];
  const issueNo = all.length;
  const word = data.words.length ? data.words[hashString(today) % data.words.length] : null;
  const upcoming = data.dates
    .filter((d) => d.yearly)
    .map((d) => ({ d, a: nextAnniversary(d.date, todayDate) }))
    .filter((x) => x.a && x.a.days <= 60)
    .sort((a, b) => a.a!.days - b.a!.days);

  const go = (s: Story) => router.push(s.href);

  return (
    <div className={g.page}>
      <SectionHeader title="the gazette" place="gazette" meta={edition === "latest" ? "today's edition" : monthLabel(`${edition}-01`)} />
      <main id="main" className={g.wrap}>
        <article className={g.paper}>
          <header className={g.masthead}>
            <div className={g.ears}>
              <span>
                price: <b>one biscuit</b>
              </span>
              <span>
                weather: <b>{weather}</b>
              </span>
            </div>
            <h1 className={g.name}>{lex.gazetteName}</h1>
            <p className={g.motto}>{lex.gazetteMotto}</p>
            <div className={g.dateline}>
              <span>No. {issueNo}</span>
              <span>{formatDay(today)}</span>
              <label className={g.edition}>
                <span className={k.srOnly}>Edition</span>
                <select value={edition} onChange={(e) => setEdition(e.target.value)}>
                  <option value="latest">latest news</option>
                  {editions.map((e) => (
                    <option key={e} value={e}>
                      {monthLabel(`${e}-01`)}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </header>

          {!lead && <p className={g.quiet}>A quiet month. Nothing happened, which is news in itself.</p>}

          {lead && (
            <div className={g.front}>
              <section className={g.leadCol}>
                <button type="button" className={g.story} onClick={() => go(lead)}>
                  <span className={g.kicker}>{lead.section}</span>
                  <span className={g.leadHead}>{lead.headline}</span>
                  <span className={g.byline}>{formatDay(lead.date)} · from our correspondent</span>
                  <span className={g.leadBody}>{lead.body}</span>
                </button>
                <div className={g.seconds}>
                  {second.map((s) => (
                    <button key={s.id} type="button" className={g.story} onClick={() => go(s)}>
                      <span className={g.kicker}>{s.section}</span>
                      <span className={g.head2}>{s.headline}</span>
                      <span className={g.body}>{s.body}</span>
                    </button>
                  ))}
                </div>
              </section>

              <aside className={g.side}>
                <section className={g.box}>
                  <h2 className={g.boxTitle}>the town in numbers</h2>
                  <dl className={g.numbers}>
                    <dt>notes on the board</dt>
                    <dd>{data.quotes.length}</dd>
                    <dt>cafés visited</dt>
                    <dd>{new Set(data.cafeVisits.filter((v) => v.status !== "want").map((v) => v.establishmentId || v.cafe)).size}</dd>
                    <dt>cookies judged</dt>
                    <dd>{data.cookies.length}</dd>
                    <dt>{lex.outingsName}</dt>
                    <dd>{data.outings.length}</dd>
                    <dt>pats given to {lex.dogName}</dt>
                    <dd>{counts.pats}</dd>
                  </dl>
                </section>
                <section className={g.box}>
                  <h2 className={g.boxTitle}>sightings</h2>
                  <p className={g.body}>
                    {counts.sightings === 0
                      ? `No reports of ${lex.secretName} this week. Residents are advised that this is exactly what it wants you to think.`
                      : `${lex.secretName}: ${plural(counts.sightings, "confirmed sighting")}. Officials decline to comment.`}
                  </p>
                </section>
                {word && (
                  <section className={g.box}>
                    <h2 className={g.boxTitle}>word of the day</h2>
                    <p className={g.body}>
                      <b className={g.word}>{word.word}</b> <i>{word.partOfSpeech}</i>. {word.definition}
                    </p>
                  </section>
                )}
                {upcoming.length > 0 && (
                  <section className={g.box}>
                    <h2 className={g.boxTitle}>coming up</h2>
                    <ul className={g.upcoming}>
                      {upcoming.map(({ d, a }) => (
                        <li key={d.id}>
                          <b>{d.title}</b>, {a!.days === 0 ? "today" : `in ${plural(a!.days, "day")}`}
                          {a!.years !== null && a!.years > 0 && ` (${plural(a!.years, "year")})`}
                        </li>
                      ))}
                    </ul>
                  </section>
                )}
              </aside>
            </div>
          )}

          {briefs.length > 0 && (
            <section className={g.briefs} aria-label="In brief">
              <h2 className={g.briefsTitle}>in brief</h2>
              <div className={g.briefCols}>
                {briefs.map((s) => (
                  <button key={s.id} type="button" className={cx(g.story, g.brief)} onClick={() => go(s)}>
                    <span className={g.kicker}>{s.section}</span>
                    <span className={g.head3}>{s.headline}</span>
                    <span className={g.body}>{s.body}</span>
                  </button>
                ))}
              </div>
            </section>
          )}
          <footer className={g.foot}>Printed and published in {lex.townName}. Nobody else reads it, and that&apos;s fine.</footer>
        </article>
      </main>
    </div>
  );
}

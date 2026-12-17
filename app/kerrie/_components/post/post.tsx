"use client";

import { useState } from "react";
import k from "../../kerrie.module.css";
import r from "../rooms/rooms.module.css";
import s from "./post.module.css";
import { Dialog } from "../dialog";
import { useToast } from "../providers";
import { Nothing, Room, Section, Spot, line, range } from "../rooms/room";
import { useLedger } from "../rooms/use-ledger";
import { Someone } from "../rooms/us";
import { useLooks } from "../town/wardrobe";
import { useData } from "../../_lib/store";
import { PEOPLE, PERSON_IDS, type Letter } from "../../_lib/types";
import { cx, formatDay, nowIso, todayIso } from "../../_lib/util";

const KIND = { letter: "a letter", postcard: "a postcard", note: "a note" };

export function Post() {
  const { me } = useData();
  const toast = useToast();
  const looks = useLooks();
  const other = PERSON_IDS.find((p) => p !== me)!;
  const them = PEOPLE[other].name;
  const today = todayIso();
  const [reading, setReading] = useState("");
  const post = useLedger<"letters">("letters", {
    prefix: "letter-",
    blank: () => ({ id: "", from: me, to: other, kind: "letter", subject: "", body: "", openOn: "", openedAt: "", kept: false }),
    fields: [
      { key: "kind", kind: "choice", label: "what are you sending?", options: [{ id: "letter", label: "a letter" }, { id: "postcard", label: "a postcard" }, { id: "note", label: "a quick note" }] },
      { key: "subject", kind: "text", label: "on the envelope", max: 60 },
      { key: "body", kind: "textarea", label: `Dear ${them},`, max: 8000 },
      { key: "openOn", kind: "date", label: "not to be opened before", hint: "Leave it empty to send it now. Until that day, they can't see it." },
    ],
    titles: [`Write to ${them}`, "Change it before it's opened"],
    saved: ["Posted.", "Changed, and back in the bag."],
    gone: "Fished back out of the postbox.",
    tidy: (d) => (d.body.trim() ? d : "There's nothing written yet."),
  });
  const sealed = (l: Letter) => l.openOn > today;
  // The database doesn't even send over a letter that isn't due; the demo hides it here.
  const mine = post.items.filter((l) => l.to === me && !sealed(l)).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const unopened = mine.filter((l) => !l.openedAt);
  const opened = mine.filter((l) => l.openedAt).sort((a, b) => Number(b.kept) - Number(a.kept) || b.openedAt.localeCompare(a.openedAt));
  const sent = post.items.filter((l) => l.from === me).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const letter = post.items.find((l) => l.id === reading);

  const open = (l: Letter) => {
    setReading(l.id);
    if (l.to === me && !l.openedAt) void post.save({ ...l, openedAt: nowIso() });
  };
  const envelope = (l: Letter) => (
    <li key={l.id}>
      <button type="button" className={cx(s.envelope, s[l.kind])} onClick={() => open(l)}>
        <svg viewBox="0 0 60 60" width={54} height={54} aria-hidden="true">
          <path d="M6 6h48v48H6z" fill="#fbf6ec" stroke="#3b2b22" strokeWidth={2.4} strokeDasharray="5 3" />
          <path d="M14 46c8-22 20-30 32-30-2 16-12 28-32 30z" fill={l.from === "abby" ? "#c98f86" : "#6f8ea6"} stroke="#3b2b22" strokeWidth={2} />
        </svg>
        <strong>{PEOPLE[l.to].name}</strong>
        <span>{l.subject || KIND[l.kind]}</span>
        <small>from {PEOPLE[l.from].name}</small>
      </button>
    </li>
  );

  return (
    <Room
      title="the post office" place="post"
      meta={unopened.length ? `${unopened.length} for you` : undefined}
      scene={
        <svg viewBox="0 0 1100 360" preserveAspectRatio="xMidYMax slice" role="group" aria-label="The post office counter">
          <rect width={1100} height={360} fill="#e6d4ac" />
          <path d="M0 0h1100v30H0z" fill="#a3302a" {...line} />
          {range(19).map((i) => (
            <path key={i} d={`M${i * 60} 30q30 26 60 0z`} fill={i % 2 ? "#fbf6ec" : "#a3302a"} {...line} strokeWidth={2} />
          ))}
          {/* pigeonholes */}
          <g {...line}>
            <path d="M60 70h320v170H60z" fill="#7d5034" />
            {range(20).map((i) => (
              <g key={i}>
                <path d={`M${70 + (i % 5) * 61} ${80 + Math.floor(i / 5) * 39}h54v32h-54z`} fill="#4a2f20" strokeWidth={2} />
                {(i * 7) % 3 !== 0 && <path d={`M${78 + (i % 5) * 61} ${108 + Math.floor(i / 5) * 39}l${4 + (i % 3) * 2}-20h${26 - (i % 4) * 3}l-4 20z`} fill={["#fbf6ec", "#f1d9a8", "#cddbdc"][i % 3]} strokeWidth={1.8} />}
              </g>
            ))}
          </g>
          <g {...line}>
            <path d="M430 84h150v96H430z" fill="#2c3a35" />
            <text x={505} y={124} textAnchor="middle" stroke="none" fill="#f3db8c" style={{ fontFamily: "var(--k-font-hand), cursive", fontSize: 27, fontWeight: 700 }}>
              next collection
            </text>
            <text x={505} y={156} textAnchor="middle" stroke="none" fill="#f3ecdb" style={{ fontFamily: "var(--k-font-hand), cursive", fontSize: 25 }}>
              any minute
            </text>
          </g>
          <rect y={300} width={1100} height={60} fill="#8a5a3b" />
          <path d="M0 300h1100" stroke="#3b2b22" strokeWidth={3} />
          <Someone look={looks[me]} x={690} y={348} scale={1.6} />
          {/* counter, with today's post */}
          <path d="M380 330V236h220v94z" fill="#a3302a" {...line} />
          <path d="M366 236h248v-16H366z" fill="#b98a5e" {...line} />
          <path d="M400 254h180v58H400z" fill="none" stroke="rgba(0,0,0,.3)" strokeWidth={3} />
          <g {...line}>
            <path d="M408 220v-10h60v10zM426 210v-16h24v16z" fill="#33465b" strokeWidth={2} />
            <path d="M430 194q8-12 16 0" fill="none" />
            <path d="M520 220c0-24 34-24 34 0z" fill="#d8a748" strokeWidth={2} />
            <path d="M537 200v-6" />
          </g>
          {unopened.slice(0, 5).map((l, i) => (
            <Spot key={l.id} label={`Open ${KIND[l.kind]} from ${PEOPLE[l.from].name}`} onPress={() => open(l)}>
              <g transform={`translate(${470 + (i % 3) * 9} ${214 - i * 7}) rotate(${(i % 2 ? -1 : 1) * (3 + i)})`} {...line}>
                <path d="M-34 -18h68v22h-68z" fill="#fbf6ec" />
                <path d="M-34 -18l34 15 34-15" fill="none" strokeWidth={2} />
              </g>
            </Spot>
          ))}
          <Spot label={`Write to ${them}`} onPress={() => post.edit()}>
            <g transform="translate(850 340)" {...line}>
              <path d="M-52 0v-196c0-46 104-46 104 0V0z" fill="#b5322b" />
              <path d="M-60 -190c4-56 116-56 120 0z" fill="#b5322b" />
              <path d="M-60 -190h120v12H-60zM-58 -8H58V6H-58z" fill="#8f2620" />
              <path d="M-34 -158h68v12h-68z" fill="#2a1c18" />
              <path d="M-26 -130h52v42h-52z" fill="#fbf6ec" />
              <text y={-112} textAnchor="middle" stroke="none" fill="#3b2b22" style={{ fontFamily: "var(--k-font-hand), cursive", fontSize: 19, fontWeight: 700 }}>
                write
              </text>
              <text y={-94} textAnchor="middle" stroke="none" fill="#3b2b22" style={{ fontFamily: "var(--k-font-hand), cursive", fontSize: 18 }}>
                home
              </text>
              <path d="M-36 -72h72v56h-72z" fill="none" stroke="rgba(0,0,0,.3)" />
            </g>
          </Spot>
          <g {...line}>
            <path d="M960 340v-66h80v66z" fill="#d6bc93" />
            <path d="M960 274l14-18h80l-14 18zM1040 274l14-18v66l-14 18z" fill="#c2a273" />
            <path d="M1000 274v66M960 304h80" stroke="#a9553f" strokeWidth={4} />
          </g>
        </svg>
      }
    >
      <Section
        title="For you"
        action={
          <button type="button" className={`${k.btn} ${k.btnPrimary}`} onClick={() => post.edit()}>
            write to {them}
          </button>
        }
      >
        {unopened.length ? <ul className={s.pile}>{unopened.map(envelope)}</ul> : <Nothing>No unopened post.</Nothing>}
      </Section>

      <Section title="Opened">
        {opened.length ? (
          <ul className={r.log}>
            {opened.map((l) => (
              <li key={l.id}>
                <span className={r.when}>{formatDay(l.createdAt)}</span>
                <div>
                  <h3>
                    <button type="button" className={s.reread} onClick={() => open(l)}>
                      {l.subject || KIND[l.kind]}
                    </button>
                  </h3>
                  <p className={s.peek}>{l.body}</p>
                </div>
                <button type="button" className={r.quiet} aria-pressed={l.kept} onClick={() => void post.save({ ...l, kept: !l.kept })}>
                  {l.kept ? "in the shoebox" : "keep in the shoebox"}
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <Nothing>Nothing opened yet.</Nothing>
        )}
      </Section>

      <Section title="Sent">
        {sent.length ? (
          <ul className={r.log}>
            {sent.map((l) => (
              <li key={l.id}>
                <span className={r.when}>{formatDay(l.createdAt)}</span>
                <div>
                  <h3>
                    <button type="button" className={s.reread} onClick={() => open(l)}>
                      {l.subject || KIND[l.kind]}
                    </button>
                  </h3>
                  <p>{l.openedAt ? `${them} opened it on ${formatDay(l.openedAt)}.` : sealed(l) ? `Waiting until ${formatDay(l.openOn)}.` : "Not opened yet."}</p>
                </div>
                {!l.openedAt && (
                  <button type="button" className={r.quiet} aria-label={`Change ${l.subject || KIND[l.kind]}`} onClick={() => post.edit(l)}>
                    change
                  </button>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <Nothing>You haven&apos;t sent anything yet.</Nothing>
        )}
      </Section>

      <Dialog open={!!letter} onClose={() => setReading("")} title={letter?.subject || (letter ? KIND[letter.kind] : "")}>
        {letter && (
          <div className={cx(s.paper, letter.kind === "postcard" && s.card)}>
            <p className={s.date}>{formatDay(letter.createdAt)}</p>
            <p>Dear {PEOPLE[letter.to].name},</p>
            <p>{letter.body}</p>
            <p className={s.sign}>{PEOPLE[letter.from].name}</p>
            {letter.to === me && (
              <div className={k.dialogActions}>
                <button type="button" className={k.btn} onClick={() => void post.save({ ...letter, kept: !letter.kept }).then((ok) => ok && toast(letter.kept ? "Out of the shoebox." : "In the shoebox, safe."))}>
                  {letter.kept ? "take out of the shoebox" : "keep in the shoebox"}
                </button>
                <span className={k.spacer} />
                <button type="button" className={`${k.btn} ${k.btnPrimary}`} onClick={() => (setReading(""), post.edit({ subject: letter.subject ? `re: ${letter.subject.replace(/^re: /, "")}`.slice(0, 60) : "" }))}>
                  write back
                </button>
              </div>
            )}
          </div>
        )}
      </Dialog>
      {post.ui}
    </Room>
  );
}

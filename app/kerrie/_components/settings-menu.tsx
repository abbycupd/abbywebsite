"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import k from "../kerrie.module.css";
import { useData } from "../_lib/store";
import { hasAccounts, isLocalDemo } from "../_lib/data/repository";
import { PEOPLE, PERSON_IDS, type Quote, NOTE_COLOURS, NOTE_STYLES } from "../_lib/types";
import { newId, seeded, todayIso } from "../_lib/util";
import { useToast } from "./providers";
import { KeyIcon } from "./icons";
import { ConfirmDialog } from "./dialog";

/** "Who's here" + where the data lives + prototype-only demo tools. */
export function SettingsMenu({ tone = "light" }: { tone?: "light" | "dark" }) {
  const { repo, me, setMe, reload, save, data, signOut } = useData();
  const account = hasAccounts(repo) ? repo : null;
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState<null | "reset" | "clear">(null);
  const wrap = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const local = isLocalDemo(repo) ? repo : null;
  const testCount = data.quotes.filter((q) => q.id.startsWith("test-")).length;

  const newPassword = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    try {
      await account?.changePassword(String(new FormData(form).get("password")));
      form.reset();
      toast("New password set.");
    } catch (err) {
      toast(err instanceof Error ? err.message : "That didn't work.");
    }
  };

  const addStressNotes = async () => {
    const rand = seeded(Date.now());
    const bits = ["the soup", "a tiny dog", "the tram", "that bookshop", "an umbrella", "the lighthouse", "cinnamon buns", "the map"];
    const verbs = ["is honestly", "was clearly", "might be", "deserves to be", "will always be"];
    const ends = ["the best thing ever", "a personality", "suspicious", "our whole thing", "too much, and also not enough"];
    const pick = <T,>(a: T[]) => a[Math.floor(rand() * a.length)];
    const notes: Quote[] = Array.from({ length: 300 }, (_, i) => ({
      id: newId("test-"),
      createdAt: "",
      updatedAt: "",
      createdBy: null,
      updatedBy: null,
      text: `${pick(bits)} ${pick(verbs)} ${pick(ends)}. (test note ${i + 1})`,
      saidBy: rand() > 0.5 ? "abby" : "kerrie",
      date: todayIso(),
      context: "Generated to test the board with lots of notes",
      placeId: null,
      locationName: "",
      colour: pick(NOTE_COLOURS).id,
      style: pick(NOTE_STYLES).id,
      x: Math.round(200 + rand() * 7600),
      y: Math.round(2700 + rand() * 3600),
      rotation: Math.round((rand() - 0.5) * 80) / 10,
      favourite: false,
    }));
    if (await save("quotes", notes)) toast("Pinned 300 test notes below the demo ones.");
  };

  const removeStressNotes = async () => {
    if (!repo) return;
    for (const q of data.quotes.filter((x) => x.id.startsWith("test-"))) await repo.remove("quotes", q.id);
    await reload("quotes");
    toast("Test notes taken down.");
  };

  return (
    <div className={k.settingsWrap} ref={wrap}>
      <button
        type="button"
        className={`${k.iconBtn} ${tone === "dark" ? "" : ""}`}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label="Settings and data"
        onClick={() => setOpen((o) => !o)}
      >
        <KeyIcon />
      </button>
      {open && (
        <div className={k.settingsPanel} role="dialog" aria-label="Settings and data">
          {account ? (
            <>
              <h2>hello, {PEOPLE[me].name}</h2>
              <div className={k.settingsList}>
                <button type="button" className={k.btn} onClick={() => void signOut()}>
                  Sign out
                </button>
              </div>
              <form className={k.gateForm} onSubmit={newPassword}>
                <input type="text" name="username" autoComplete="username" hidden readOnly />
                <label>
                  <span>choose a new password</span>
                  <input className={k.input} name="password" type="password" autoComplete="new-password" minLength={12} required />
                </label>
                <button type="submit" className={k.btn}>
                  Change it
                </button>
              </form>
            </>
          ) : (
            <>
          <h2>who&apos;s here?</h2>
          <p>New things you add are signed with this name.</p>
          <div className={k.chips} role="group" aria-label="I am">
            {PERSON_IDS.map((p) => (
              <button key={p} type="button" className={k.chip} aria-pressed={me === p} onClick={() => setMe(p)}>
                {PEOPLE[p].name}
              </button>
            ))}
          </div>
            </>
          )}
          <hr />
          <h2>where things live</h2>
          {repo && (
            <>
              <p>
                <span className={k.pill}>{repo.source.label}</span>
              </p>
              <p>{repo.source.detail}</p>
            </>
          )}
          {local && (
            <>
              <hr />
              <h2>prototype tools</h2>
              <div className={k.settingsList}>
                {testCount === 0 ? (
                  <button type="button" className={k.btn} onClick={addStressNotes}>
                    Pin 300 test notes
                  </button>
                ) : (
                  <button type="button" className={k.btn} onClick={removeStressNotes}>
                    Remove {testCount} test notes
                  </button>
                )}
                <button type="button" className={k.btn} onClick={() => setConfirm("reset")}>
                  Restore the demo town
                </button>
                <button type="button" className={`${k.btn} ${k.btnDanger}`} onClick={() => setConfirm("clear")}>
                  Start with an empty town
                </button>
              </div>
            </>
          )}
        </div>
      )}
      <ConfirmDialog
        open={confirm === "reset"}
        title="Restore the demo town?"
        body="Everything in this browser goes back to the fictional demo content. Anything you've added here will be lost."
        confirmLabel="Restore demo"
        onClose={() => setConfirm(null)}
        onConfirm={async () => {
          local?.resetDemo();
          await reload();
          toast("Demo town restored.");
        }}
      />
      <ConfirmDialog
        open={confirm === "clear"}
        title="Start with an empty town?"
        body="Removes every note, place, memory and wish from this browser, demo ones included."
        confirmLabel="Empty it"
        onClose={() => setConfirm(null)}
        onConfirm={async () => {
          local?.clearEverything();
          await reload();
          toast("A blank town. Lovely.");
        }}
      />
    </div>
  );
}

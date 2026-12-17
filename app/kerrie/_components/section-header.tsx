"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import k from "../kerrie.module.css";
import { BackIcon } from "./icons";
import { SettingsMenu } from "./settings-menu";
import { useLexicon } from "../_lib/lexicon";
import type { DestId } from "../_lib/town/plan";

/** The wooden plank across the top of every section. `place` picks up the name it's been given in the Town Hall. */
export function SectionHeader({ title, place, meta, children }: { title: string; place?: DestId; meta?: ReactNode; children?: ReactNode }) {
  const lex = useLexicon();
  return (
    <header className={k.plank}>
      <Link href="/kerrie" className={k.backSign}>
        <BackIcon size={18} />
        <span>
          street<span className={k.srOnly}> (back to the town)</span>
        </span>
      </Link>
      <h1 className={k.plankTitle}>{(place && lex.places[place]?.name) || title}</h1>
      {meta && <span className={k.plankMeta}>{meta}</span>}
      {children}
      <SettingsMenu />
    </header>
  );
}

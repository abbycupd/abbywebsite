import Link from "next/link";
import type { ReactNode } from "react";
import k from "../kerrie.module.css";
import { BackIcon } from "./icons";
import { SettingsMenu } from "./settings-menu";

/** The wooden plank across the top of every section. */
export function SectionHeader({ title, meta, children }: { title: string; meta?: ReactNode; children?: ReactNode }) {
  return (
    <header className={k.plank}>
      <Link href="/kerrie" className={k.backSign}>
        <BackIcon size={18} />
        <span>
          street<span className={k.srOnly}> (back to the town)</span>
        </span>
      </Link>
      <h1 className={k.plankTitle}>{title}</h1>
      {meta && <span className={k.plankMeta}>{meta}</span>}
      {children}
      <SettingsMenu />
    </header>
  );
}

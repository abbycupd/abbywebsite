"use client";

import { useState, type ReactNode } from "react";
import { useToast } from "../providers";
import { BLANK_META, RecordEditor, type FieldSpec } from "../logbook/kit";
import { useCollection } from "../../_lib/store";
import { safeLink } from "../../_lib/links";
import type { CollectionMap, CollectionName } from "../../_lib/types";
import { newId } from "../../_lib/util";

type Meta = "createdAt" | "updatedAt" | "createdBy" | "updatedBy";
export type DraftOf<K extends CollectionName> = Omit<CollectionMap[K], Meta>;

interface Opts<K extends CollectionName> {
  prefix: string;
  blank: () => DraftOf<K>;
  fields: FieldSpec[];
  /** Dialog titles: adding, then changing. */
  titles: [string, string];
  saved?: [string, string];
  gone?: string;
  /** Last look before it's kept: return a string to refuse, or the tidied record. */
  tidy?: (d: DraftOf<K>) => DraftOf<K> | string;
}

/**
 * One list that can be added to, changed, removed and un-removed: the paper
 * form, the messages and the undo. Rooms only decide how things look.
 */
export function useLedger<K extends CollectionName>(c: K, o: Opts<NoInfer<K>>) {
  const { items, save, remove } = useCollection(c);
  const toast = useToast();
  const [draft, setDraft] = useState<DraftOf<K> | null>(null);
  const [empty] = useState(o.blank);
  type Rec = CollectionMap[K];
  const list = items as Rec[];

  const write = async (d: DraftOf<K>): Promise<boolean> => {
    const given = d as DraftOf<K> & { id: string; url?: string };
    if (typeof given.url === "string" && given.url.trim()) {
      if (!safeLink(given.url)) {
        toast("That link doesn't look right.");
        return false;
      }
      given.url = safeLink(given.url);
    }
    const tidied = o.tidy ? o.tidy({ ...given }) : given;
    if (typeof tidied === "string") {
      toast(tidied);
      return false;
    }
    const old = list.find((x) => (x as { id: string }).id === given.id);
    const rec = { ...(old ?? BLANK_META), ...tidied, id: given.id || newId(o.prefix) } as unknown as Rec;
    if (!(await save(rec))) return false;
    toast(old ? o.saved?.[1] ?? "Saved." : o.saved?.[0] ?? "Added.");
    return true;
  };
  const drop = async (id: string) => {
    const rec = list.find((x) => (x as { id: string }).id === id);
    if (rec && (await remove(id))) toast(o.gone ?? "Gone.", { label: "Undo", onAction: () => void save(rec) });
  };

  const id = (draft as { id?: string } | null)?.id ?? "";
  const ui: ReactNode = (
    <RecordEditor<DraftOf<K> & Record<string, unknown>>
      open={!!draft}
      title={id ? o.titles[1] : o.titles[0]}
      initial={(draft ?? empty) as DraftOf<K> & Record<string, unknown>}
      fields={o.fields}
      submitLabel={id ? "Save" : "Add it"}
      deleteLabel="Remove it"
      onSave={(d) => void write(d).then((ok) => ok && setDraft(null))}
      onDelete={id ? () => void drop(id).then(() => setDraft(null)) : undefined}
      onClose={() => setDraft(null)}
    />
  );
  return {
    items: list,
    /** Open the form: blank, part-filled, or with something that's already here. */
    edit: (d?: Partial<DraftOf<K>> | Rec) => setDraft({ ...o.blank(), ...d } as DraftOf<K>),
    save,
    drop,
    ui,
  };
}

"use client";

import { useEffect, useState } from "react";
import type { Artwork, Outfit } from "./types";
import { usePicture } from "../_components/photo";

/*
 * Our own character sheets. The drawings are private: they're fetched through
 * the data layer, never bundled, and the town falls back to paper puppets when
 * there aren't any (which is what the public demo shows).
 *
 * A sheet is a grid of equal cells with the feet always on the same spot. A
 * second, matching picture says which pixels are coat, trousers, shoes or
 * knitwear, so clothes can be dyed here in the browser.
 */

export const CELL = { w: 176, h: 312, x: 88, y: 304, cols: 6, rows: 3, k: 0.43 };
export const DOG_CELL = { w: 264, h: 222, x: 132, y: 214, cols: 5, rows: 3, k: 0.44 };

/** Cell numbers on a person's sheet. */
export const POSE = { front: 0, blink: 1, front1: 2, front2: 3, walk: 4, back: 10, back1: 11, back2: 12, chair: 13, bench: 14, coffee: 15 };
export const DOG_POSE = { walk: 0, stand: 6, wag: 7, sit: 8, sitBlink: 9, lie: 10, sleep: 11, play: 12, front: 13 };

export function boxOf(cell: typeof CELL, n: number): string {
  return `${(n % cell.cols) * cell.w} ${Math.floor(n / cell.cols) * cell.h} ${cell.w} ${cell.h}`;
}

export interface Dyes {
  top: string;
  legs: string;
  shoes: string;
  knit: string;
}
export const dyesOf = (o?: Partial<Outfit>): Dyes => ({ top: o?.dyeTop ?? "", legs: o?.dyeLegs ?? "", shoes: o?.dyeShoes ?? "", knit: o?.dyeKnit ?? "" });

const done = new Map<string, Promise<string>>();
if (typeof window !== "undefined")
  window.addEventListener("realville:signed-out", () => {
    done.forEach((p) => p.then((u) => URL.revokeObjectURL(u)).catch(() => undefined));
    done.clear();
  });

const load = (src: string) =>
  new Promise<HTMLImageElement>((ok, no) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = () => no(new Error("picture"));
    i.src = src;
  });

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/** Repaints the dyed parts, keeping every fold and stitch by brightness. */
async function dye(sheet: string, parts: string, d: Dyes): Promise<string> {
  const [a, b] = await Promise.all([load(sheet), load(parts)]);
  const draw = (img: HTMLImageElement) => {
    const c = document.createElement("canvas");
    c.width = a.naturalWidth;
    c.height = a.naturalHeight;
    const x = c.getContext("2d", { willReadFrequently: true })!;
    x.drawImage(img, 0, 0);
    return { c, x, px: x.getImageData(0, 0, c.width, c.height) };
  };
  const art = draw(a);
  const mask = draw(b).px.data;
  const px = art.px.data;
  const want = [null, d.top, d.legs, d.shoes, d.knit].map((h) => (h ? rgb(h) : null));
  const sum = [0, 0, 0, 0, 0];
  const count = [0, 0, 0, 0, 0];
  const light = (i: number) => (px[i] + px[i + 1] + px[i + 2]) / 3;
  for (let i = 0; i < px.length; i += 4) {
    const r = Math.round(mask[i] / 50);
    if (want[r] && px[i + 3] > 200) {
      sum[r] += light(i);
      count[r]++;
    }
  }
  for (let i = 0; i < px.length; i += 4) {
    const r = Math.round(mask[i] / 50);
    const to = want[r];
    if (!to || !count[r]) continue;
    const shade = Math.min(1.45, light(i) / (sum[r] / count[r]));
    for (let j = 0; j < 3; j++) px[i + j] = Math.min(255, to[j] * shade);
  }
  art.x.putImageData(art.px, 0, 0);
  const blob = await new Promise<Blob | null>((ok) => art.c.toBlob(ok));
  if (!blob) throw new Error("picture");
  return URL.createObjectURL(blob);
}

/** A character's sheet, dyed to suit. "" when there isn't one (or it isn't ready). */
export function useSheet(art: Artwork | undefined, d?: Dyes): string {
  const sheet = usePicture(art?.src ?? "").url;
  const parts = usePicture(art?.parts ?? "").url;
  const key = d && parts && (d.top || d.legs || d.shoes || d.knit) ? [sheet, d.top, d.legs, d.shoes, d.knit].join("|") : "";
  const [got, setGot] = useState({ key: "", url: "" });
  useEffect(() => {
    if (!key || !sheet || !d) return;
    let live = true;
    if (!done.has(key)) done.set(key, dye(sheet, parts, d));
    done.get(key)!.then(
      (url) => live && setGot({ key, url }),
      () => done.delete(key),
    );
    return () => {
      live = false;
    };
    // the key says everything about the dyes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, sheet, parts]);
  // Between dyes, keep showing the last one rather than flashing back to undyed.
  return key ? (got.key === key ? got.url : got.url || sheet) : sheet;
}

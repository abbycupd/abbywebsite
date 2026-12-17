import { memo, type CSSProperties } from "react";
import b from "./board.module.css";
import { PEOPLE, type Quote } from "../../_lib/types";
import { cx, formatDay, hashString } from "../../_lib/util";
import { StarIcon } from "../icons";

const PIN_COLOURS = ["#c4553f", "#33465b", "#d8a748", "#5d7859", "#b46a8a"];

/** Stable per-note "randomness" so a note keeps its pin, tape and torn edge. */
export function noteLook(id: string) {
  const h = hashString(id);
  const pin = PIN_COLOURS[h % PIN_COLOURS.length];
  const fastener: "pin" | "tape" | "twoPins" = h % 7 === 0 ? "twoPins" : h % 3 === 0 ? "tape" : "pin";
  const tapeTilt = ((h >> 4) % 13) - 6;
  // Torn top and bottom edges for scraps
  const pts: string[] = [];
  const n = 9;
  for (let i = 0; i <= n; i++) pts.push(`${(i / n) * 100}% ${((h >> (i % 24)) % 5) + 0.5}%`);
  for (let i = n; i >= 0; i--) pts.push(`${(i / n) * 100}% ${100 - (((h >> ((i + 7) % 24)) % 6) + 0.5)}%`);
  return { pin, fastener, tapeTilt, clip: `polygon(${pts.join(",")})` };
}

export function textSize(text: string) {
  const n = text.length;
  return n > 200 ? 15 : n > 140 ? 17 : n > 80 ? 19 : 22;
}

/** The paper itself. Used on the board, in the pile and in the spotlight. */
export const NoteFace = memo(function NoteFace({
  quote,
  placeName,
  big = false,
}: {
  quote: Quote;
  placeName?: string;
  big?: boolean;
}) {
  const look = noteLook(quote.id);
  const where = placeName || quote.locationName;
  const style = {
    "--pin": look.pin,
    "--tape-tilt": `${look.tapeTilt}deg`,
    ...(quote.style === "scrap" ? { "--clip": look.clip } : {}),
  } as CSSProperties;
  return (
    <span className={cx(b.face, b[quote.style], b[`c_${quote.colour}`], big && b.big)} style={style}>
      <span className={b.paper}>
        <span className={b.text} style={big ? undefined : { fontSize: textSize(quote.text) }}>
          {quote.text}
        </span>
        <span className={b.by}>— {PEOPLE[quote.saidBy]?.name ?? quote.saidBy}</span>
        <span className={b.meta}>
          {formatDay(quote.date)}
          {where ? ` · ${where}` : ""}
        </span>
        <span className={b.initial} aria-hidden="true">
          {PEOPLE[quote.saidBy]?.initial}
        </span>
      </span>
      {look.fastener === "tape" ? (
        <span className={b.tape} aria-hidden="true" />
      ) : look.fastener === "twoPins" ? (
        <>
          <span className={cx(b.pin, b.pinLeft)} aria-hidden="true" />
          <span className={cx(b.pin, b.pinRight)} aria-hidden="true" />
        </>
      ) : (
        <span className={b.pin} aria-hidden="true" />
      )}
      {quote.favourite && (
        <span className={b.fav} aria-hidden="true">
          <StarIcon filled size={26} />
        </span>
      )}
    </span>
  );
});

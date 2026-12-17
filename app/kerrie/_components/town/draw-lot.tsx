import type { ReactNode } from "react";
import { HANG, archives, busStop, cottage, detached, gable, postbox, pub, seaside, shop, signpost, snug, terrace, university, type Drawn } from "./buildings";
import { NameBoard, beach, cinema, crumbWorks, farCity, library, office, park, postOffice, radio, surfShack, tower, townHall } from "./buildings-city";
import { entrance, goodbye, type Season } from "./scenery";
import { UNNAMED, type DestInfo, type DestId, type Placed } from "../../_lib/town/plan";
import type { Lexicon } from "../../_lib/lexicon";
import { hashString } from "../../_lib/util";

/** The bits of data that show up on the outside of buildings. */
export interface Facts {
  quotes: number;
  outings: number;
  toTry: number;
  headline: string;
  showing: string;
  showingNote: string;
  baked: string;
  roofCookie: boolean;
  reading: string;
  season: Season;
}

const PAINT = ["#e8d4b0", "#d9cad6", "#c9d8c5", "#ecd0bd", "#d3dde0"];

/** One lot of the street, drawn. Returns where its door is as well. */
export function drawLot({ lot, x, w, key, zone }: Placed, lex: Lexicon, info: Record<DestId, DestInfo>, f: Facts): Drawn & { front?: ReactNode; seed: number; door: number } {
  const seed = hashString(lot.kind === "landmark" ? lot.l.id : key);
  const done = (d: Drawn & { front?: ReactNode }) => ({ ...d, seed, door: d.door ?? x + w / 2 });

  /** The name given in the Town Hall, or what the signwriter put up first. */
  const sign = (id: DestId, painted: string) => lex.places[id]?.name || painted;

  switch (lot.kind) {
    case "entrance":
      return done(entrance(x, lex.townName, lex.tagline, lex.population));
    case "end":
      return done(goodbye(x, lex.townName));
    case "signpost":
      return done({ ...signpost(x, { town: lex.townName }), door: x + 196 });
    case "landmark": {
      const l = lot.l;
      const paint = (n: number) => PAINT[(seed + n) % PAINT.length];
      const d = (() => {
        switch (l.archetype) {
          case "house":
            return terrace(x, { door: l.colour, seed });
          case "cafe":
            return shop(x, { name: l.name, fascia: l.colour, contents: "cafe", seed, awning: (seed % 2 ? 1 : 3) as 1, w: 240, painted: paint(0) });
          case "bakery":
            return shop(x, { name: l.name, fascia: l.colour, contents: "bread", seed, awning: (seed % 2 ? 2 : 0) as 2, w: 240, painted: paint(2) });
          case "pub":
            return { ...pub(x, { name: l.name, tile: l.colour, seed }), door: x + 160 };
          case "snug":
            return snug(x, { name: l.name, tile: l.colour, seed });
          case "university":
            return university(x, { seed });
          case "tower":
            return tower(x, { name: l.name, colour: l.colour, seed });
          case "office":
            return office(x, { name: l.name, colour: l.colour, seed });
          case "cottage":
            return cottage(x, { door: l.colour, seed });
          case "detached":
            return detached(x, { door: l.colour, seed });
          case "seaside":
            return seaside(x, { accent: l.colour, seed, bySea: zone === "coast" });
        }
      })();
      return done(d);
    }
    case "dest": {
      switch (lot.id) {
        case "notices":
          return done(gable(x, { name: sign("notices", "notices."), seed, count: f.quotes }));
        case "coffee":
          return done(shop(x, { name: lex.coffeeName, fascia: "#33465b", contents: "cafe", seed, awning: 0, hang: HANG.cup, w: 260, board: ["flat whites &", "long chats"] }));
        case "outings":
          return done({ ...busStop(x, { label: lex.outingsName, count: f.outings }), door: x + 142 });
        case "bakeries":
          return done(shop(x, { name: sign("bakeries", "the bakery list"), fascia: "#7b5a2b", contents: "bread", seed, awning: 1, w: 250, board: ["fresh today:", `${f.toTry} to try`] }));
        case "cookies":
          return done(shop(x, { name: sign("cookies", "cookie club"), fascia: "#8a3b2b", contents: "cookies", seed, awning: 2, hang: HANG.cookie, w: 210 }));
        case "wishlist":
          return done({ ...postbox(x), door: x + 130 });
        case "gazette":
          return done(shop(x, { name: sign("gazette", "newsagent"), fascia: "#1f3b33", contents: "papers", seed, storeys: 3, awning: null, w: 230, board: ["GAZETTE", f.headline || "no news"] }));
        case "dictionary":
          return done(shop(x, { name: sign("dictionary", "words & meanings"), fascia: "#6b4a7a", contents: "books", seed, awning: 3, hang: HANG.book, w: 240 }));
        case "library":
          return done(library(x, { name: sign("library", "PUBLIC LIBRARY"), reading: f.reading }));
        case "far":
          return done(farCity(x, { name: lex.farCity }));
        case "archives":
          return done(archives(x, { name: sign("archives", "THE ARCHIVES") }));
        case "radio":
          return done(radio(x, { name: info.radio.title, seed }));
        case "cinema":
          return done(cinema(x, { name: info.cinema.title, showing: f.showing, note: f.showingNote }));
        case "crumbs":
          return done(crumbWorks(x, { name: sign("crumbs", "The Crumb Works"), baked: f.baked, trophy: f.roofCookie }));
        case "arcade":
          return done(shop(x, { name: sign("arcade", "ARCADE"), fascia: "#4a3466", contents: "cabinets", seed, awning: null, w: 230 }));
        case "travel":
          return done(shop(x, { name: sign("travel", "the travel agency"), fascia: "#2f6f78", contents: "globes", seed, awning: 0, w: 236, painted: "#e6dcc6" }));
        case "post":
          return done(postOffice(x, { name: sign("post", "POST OFFICE") }));
        case "hall":
          return done(townHall(x, { name: sign("hall", `${lex.townName} town hall`) }));
        case "park":
          return done(park(x, { name: sign("park", "the park"), season: f.season }));
        case "surf":
          return done(surfShack(x, { name: sign("surf", "the surf shack") }));
        case "beach":
          return done(beach(x));
      }
    }
  }
}

/** Boards standing on the pavement: names for buildings that don't have one painted on. */
export function boardFor({ lot, x, w }: Placed, door: number): ReactNode {
  if (lot.kind !== "landmark" || !UNNAMED.includes(lot.l.archetype)) return null;
  const left = door > x + w / 2 || lot.l.archetype === "university";
  return <NameBoard x={left ? x + w * 0.3 : x + w * 0.78} text={lot.l.name} />;
}

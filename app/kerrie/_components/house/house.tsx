"use client";

import { useEffect, useState } from "react";
import k from "../../kerrie.module.css";
import s from "./house.module.css";
import { Dialog } from "../dialog";
import { BLANK_META } from "../logbook/kit";
import { Room, Spot, Tabs, line, range, useTab } from "../rooms/room";
import { Dog, Someone } from "../rooms/us";
import { useLooks, Wardrobe } from "../town/wardrobe";
import { Calendar } from "./calendar";
import { Kitchen } from "./kitchen";
import { COLOURS, DRAW, SPOTS, type SpotSpec } from "./decor";
import { currentQuery } from "../../_lib/url";
import { useCollection, useData } from "../../_lib/store";
import { insideOf } from "../../_lib/town/plan";
import { todayIso } from "../../_lib/util";

const TABS = [["room", "the sitting room"], ["kitchen", "the kitchen"], ["calendar", "the calendar"]] as const;

export function House() {
  const { data, me } = useData();
  const decor = useCollection("decor");
  const looks = useLooks();
  const [want, setWant] = useState("");
  useEffect(() => setWant(currentQuery().get("at") ?? ""), []);
  const [tab, setTab] = useTab(["room", "kitchen", "calendar"] as const, "room");
  const [spot, setSpot] = useState<SpotSpec | null>(null);
  const [wardrobe, setWardrobe] = useState(false);
  const houses = data.landmarks.filter((l) => insideOf(l)?.href.startsWith("/kerrie/house"));
  const house = houses.find((l) => l.id === want) ?? houses[0];
  const id = house?.id ?? "home";

  const now = (sp: SpotSpec) => {
    const d = decor.items.find((x) => x.id === `${id}:${sp.id}`);
    return { item: sp.items.some((i) => i.id === d?.item) ? d!.item : sp.first, colour: d?.colour || sp.colour };
  };
  const set = (sp: SpotSpec, patch: { item?: string; colour?: string }) => {
    const old = decor.items.find((x) => x.id === `${id}:${sp.id}`);
    void decor.save({ ...(old ?? BLANK_META), id: `${id}:${sp.id}`, house: id, spot: sp.id, ...now(sp), ...patch });
  };
  const draw = (key: string) => {
    const sp = SPOTS.find((x) => x.id === key)!;
    const { item, colour } = now(sp);
    return (
      <Spot label={`Change ${sp.name}: ${sp.items.find((i) => i.id === item)?.name}`} onPress={() => setSpot(sp)} className={key === "wall" || key === "rug" ? s.flat : undefined}>
        {DRAW[key](item, colour)}
      </Spot>
    );
  };
  const day = todayIso();
  const seat = now(SPOTS.find((x) => x.id === "sofa")!).item;

  return (
    <Room
      title={house?.name ?? "home"}
      meta={house?.subtitle || undefined}
      tabs={<Tabs label="Rooms" tabs={TABS} value={tab} onPick={setTab} />}
      scene={
        <svg viewBox="0 0 1100 450" preserveAspectRatio="xMidYMax slice" role="group" aria-label="The sitting room. Press anything to change it.">
          {draw("wall")}
          <rect y={340} width={1100} height={110} fill="#b98a5e" />
          {range(5).map((i) => (
            <path key={i} d={`M0 ${358 + i * 22}h1100`} stroke="rgba(59,43,34,.28)" strokeWidth={2} />
          ))}
          {range(16).map((i) => (
            <path key={i} d={`M${(i * 173) % 1080} ${336 + (i % 5) * 22}v22`} stroke="rgba(59,43,34,.28)" strokeWidth={2} />
          ))}
          <path d="M0 340h1100" stroke="#3b2b22" strokeWidth={3} />
          {draw("window")}
          {draw("picture")}
          {draw("shelf")}
          {draw("lamp")}
          <Spot label="The calendar" onPress={() => setTab("calendar")}>
            <g {...line}>
              <path d="M356 92h70v86h-70z" fill="#fbf6ec" />
              <path d="M356 92h70v22h-70z" fill="#c4553f" />
              <path d="M391 92V80" />
              <text x={391} y={158} textAnchor="middle" stroke="none" fill="#3b2b22" style={{ fontFamily: "var(--k-font-display), Georgia, serif", fontSize: 38, fontWeight: 700 }}>
                {Number(day.slice(8))}
              </text>
            </g>
          </Spot>
          {draw("rug")}
          {draw("sofa")}
          <Someone look={looks.abby} pose="sit" x={seat === "chairs" ? 462 : 508} y={seat === "bench" ? 374 : 386} scale={1.35} />
          <Someone look={looks.kerrie} pose="sit" x={seat === "chairs" ? 652 : 608} y={seat === "bench" ? 374 : 386} scale={1.35} />
          <Dog pose="lie" x={762} y={424} scale={1.15} flip />
          {draw("plant")}
          <Spot label="The wardrobe: change your clothes" onPress={() => setWardrobe(true)}>
            <g {...line}>
              <path d="M846 388V212h160v176z" fill="#8a5a3b" />
              <path d="M838 212h176v-14H838z" fill="#9c6f47" />
              <path d="M854 222h68v156h-68zM930 222h68v156h-68z" fill="none" stroke="rgba(0,0,0,.35)" />
              <path d="M916 300v14M936 300v14" strokeWidth={5} stroke="#d8a748" />
              <path d="M922 378l6-46 10 10-8 42z" fill="#c4553f" strokeWidth={2} />
              <path d="M852 388v10M1000 388v10" strokeWidth={8} />
            </g>
          </Spot>
          <Spot label="Through to the kitchen" onPress={() => setTab("kitchen")}>
            <g {...line}>
              <path d="M1022 388V136h90v252z" fill="#f6eddc" />
              <path d="M1032 388V148h80v240z" fill="#93a98a" />
              <path d="M1046 388V232h54v156zM1046 280h54" fill="#fbf6ec" strokeWidth={2} />
              <path d="M1054 250v18M1054 296v28" stroke="#8a7a6c" strokeWidth={5} />
            </g>
          </Spot>
        </svg>
      }
    >
      {tab === "room" && (
        <div className={s.notes}>
          <p>Press anything in the room to change it: the walls, the sofa, the plant. You&apos;ll both see it.</p>
          <div className={k.chips}>
            {SPOTS.map((sp) => (
              <button key={sp.id} type="button" className={k.btn} onClick={() => setSpot(sp)}>
                {sp.name}
              </button>
            ))}
            <button type="button" className={k.btn} onClick={() => setWardrobe(true)}>
              the wardrobe
            </button>
          </div>
          {houses.length > 1 && (
            <p>
              Or call round to{" "}
              {houses
                .filter((l) => l.id !== id)
                .map((l, i) => (
                  <span key={l.id}>
                    {i > 0 && ", "}
                    <button type="button" className={s.round} onClick={() => setWant(l.id)}>
                      {l.name}
                    </button>
                  </span>
                ))}
              .
            </p>
          )}
        </div>
      )}
      {tab === "kitchen" && <Kitchen />}
      {tab === "calendar" && <Calendar />}

      <Dialog open={!!spot} onClose={() => setSpot(null)} title={spot ? `Change ${spot.name}` : ""}>
        {spot && (
          <>
            <div className={s.pick}>
              {spot.items.map((i) => (
                <button key={i.id} type="button" aria-pressed={now(spot).item === i.id} onClick={() => set(spot, { item: i.id })}>
                  <svg viewBox={BOX[spot.id]} aria-hidden="true">
                    {DRAW[spot.id](i.id, now(spot).colour)}
                  </svg>
                  {i.name}
                </button>
              ))}
            </div>
            <div className={k.swatches}>
              {COLOURS.map((c, i) => (
                <label key={c} className={k.swatch}>
                  <input type="radio" name="decor-colour" checked={now(spot).colour === c} onChange={() => set(spot, { colour: c })} aria-label={`colour ${i + 1}`} />
                  <span style={{ background: c }} />
                </label>
              ))}
            </div>
          </>
        )}
      </Dialog>
      <Wardrobe open={wardrobe} start={me} onClose={() => setWardrobe(false)} />
    </Room>
  );
}

/** Where to point the camera at each thing, for the little pictures. */
const BOX: Record<string, string> = {
  wall: "0 60 300 240",
  window: "30 30 280 230",
  picture: "440 40 232 156",
  sofa: "370 200 374 200",
  rug: "270 340 590 110",
  lamp: "600 0 260 380",
  plant: "230 140 180 260",
  shelf: "800 0 224 180",
};

"use client";

import s from "../town/realville.module.css";
import { DogArt } from "../town/critters";
import { Cell, Person as Puppet, type Look } from "../town/people";
import { DOG_CELL, DOG_POSE, POSE, useSheet } from "../../_lib/art";
import { useData } from "../../_lib/store";

/** One of us in a room's drawing, sitting or standing, dressed as we are in town. */
export function Someone({ look, pose = "stand", x, y, scale = 1, flip = false }: { look: Look; pose?: "stand" | "sit" | "coffee" | "back"; x: number; y: number; scale?: number; flip?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -scale : scale} ${scale})`}>
      {look.sheet ? (
        <Cell sheet={look.sheet} n={{ stand: POSE.front, sit: POSE.bench, coffee: POSE.coffee, back: POSE.back }[pose]} />
      ) : (
        <g className={s.person} data-face={pose === "back" ? "back" : "front"} data-action={pose === "sit" ? "sit" : pose === "coffee" ? "coffee" : "none"}>
          <Puppet look={look} view={pose === "back" ? "back" : "front"} />
        </g>
      )}
    </g>
  );
}

export function useDogSheet(): string {
  const { data } = useData();
  return useSheet(data.artwork.find((a) => a.sheet === "dog"));
}

export function Dog({ pose = "sit", x, y, scale = 1, flip = false }: { pose?: keyof typeof DOG_POSE; x: number; y: number; scale?: number; flip?: boolean }) {
  const sheet = useDogSheet();
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -scale : scale} ${scale})`}>
      {sheet ? (
        <>
          <ellipse cx={0} cy={1} rx={38} ry={5} fill="rgba(59,43,34,.18)" />
          <Cell sheet={sheet} n={DOG_POSE[pose]} cell={DOG_CELL} />
        </>
      ) : (
        <g className={s.dog} data-pose={pose === "stand" || pose === "walk" ? "stand" : "sit"}>
          <DogArt />
        </g>
      )}
    </g>
  );
}

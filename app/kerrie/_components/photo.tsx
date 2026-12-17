"use client";

/* eslint-disable @next/next/no-img-element -- photos are local data: URLs or private Drive blobs, which next/image can't optimise on a static export */
import { useEffect, useState } from "react";
import { useData } from "../_lib/store";
import type { Photo } from "../_lib/types";

const INK = "#3b2b22";
const s = { stroke: INK, strokeWidth: 2.2, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };

/**
 * Renders a memory photo. Demo data uses `illustration:<name>` so the repo
 * never contains real photographs; real ones are in our private bucket and are
 * fetched with the signed-in person's own login.
 */
export function PhotoView({ photo, className }: { photo: Photo; className?: string }) {
  if (photo.src.startsWith("illustration:")) {
    const name = photo.src.slice("illustration:".length);
    return (
      <svg className={className} viewBox="0 0 200 150" role="img" aria-label={photo.alt}>
        <rect width={200} height={150} fill="#f2e3cb" />
        {ILLUSTRATIONS[name] ?? ILLUSTRATIONS.cafe}
      </svg>
    );
  }
  return <StoredPhoto photo={photo} className={className} />;
}

/** Any stored picture, as something an <img> can show. "" until it's ready. */
export function usePicture(src: string): { url: string; failed: boolean } {
  const { repo } = useData();
  const plain = !src.startsWith("bucket:");
  const [got, setGot] = useState<{ src: string; url: string; failed: boolean }>({ src: "", url: "", failed: false });
  useEffect(() => {
    if (plain || !repo) return;
    let live = true;
    repo.picture(src).then(
      (url) => live && setGot({ src, url, failed: false }),
      () => live && setGot({ src, url: "", failed: true }),
    );
    return () => {
      live = false;
    };
  }, [src, plain, repo]);
  return plain ? { url: src, failed: false } : got.src === src ? got : { url: "", failed: false };
}

function StoredPhoto({ photo, className }: { photo: Photo; className?: string }) {
  const { url, failed } = usePicture(photo.src);
  if (url) return <img className={className} src={url} alt={photo.alt} loading="lazy" decoding="async" />;
  return (
    <div className={className} role="img" aria-label={photo.alt} style={{ display: "grid", placeItems: "center", background: "#e8dcc6", fontSize: 13 }}>
      {failed ? "this one didn't load" : "developing…"}
    </div>
  );
}

const ILLUSTRATIONS: Record<string, JSX.Element> = {
  cafe: (
    <g {...s}>
      <rect x={0} y={96} width={200} height={54} fill="#b8684c" />
      <path d="M0 96h200" />
      <ellipse cx={100} cy={100} rx={70} ry={14} fill="#efe4d0" />
      <path d="M58 98h22v-20H58zM120 98h22v-20h-22z" fill="#fbf6ec" />
      <path d="M80 82c8 0 8 10 0 10M142 82c8 0 8 10 0 10" fill="none" />
      <path d="M64 70c-4-6 4-8 0-14M126 70c-4-6 4-8 0-14" stroke="rgba(59,43,34,.5)" fill="none" />
      <path d="M88 100c2-12 22-14 26 0" fill="#e0b062" />
      <path d="M94 98c1-5 4-7 6-8M108 98c-1-5-4-7-6-8" fill="none" strokeWidth={1.4} />
      <path d="M150 20v30M130 50h40l-6-14h-28z" fill="#d8a748" />
    </g>
  ),
  swanboat: (
    <g {...s}>
      <rect y={92} width={200} height={58} fill="#a9c1c8" />
      <path d="M10 112c8-4 12 4 20 0M60 126c8-4 12 4 20 0M140 118c8-4 12 4 20 0" fill="none" stroke="#6f8ea6" />
      <path d="M40 100h100l-10 16H52z" fill="#fbf6ec" />
      <path d="M124 100c4-20 8-40 0-52-6-8-18-4-14 6 3 6 10 4 10-2" fill="#fbf6ec" />
      <path d="M112 52l-8 2 7 3" fill="#d8a748" />
      <path d="M56 100V82h60v18M56 82l-4-8M116 82l4-8" fill="none" />
      <path d="M68 82v18M84 82v18M100 82v18" strokeWidth={1.4} />
      <circle cx={30} cy={40} r={14} fill="#f0bd63" />
    </g>
  ),
  rain: (
    <g {...s}>
      <path d="M0 150V60h50v90M50 150V44h60v106M110 150V70h50v80M160 150V52h40v98" fill="#a6533f" />
      <path d="M12 76h10v14H12zM28 76h10v14H28zM62 60h12v16H62zM86 60h12v16H86zM122 86h10v14h-10zM172 68h12v16h-12z" fill="#cddbdc" strokeWidth={1.6} />
      <path d="M140 150V96M130 96h20l-4-12h-12z" fill="#2f2b2a" />
      {Array.from({ length: 22 }, (_, i) => (
        <path key={i} d={`M${(i * 37) % 200} ${(i * 23) % 120}l-4 10`} stroke="#6f8ea6" strokeWidth={1.8} />
      ))}
    </g>
  ),
  books: (
    <g {...s}>
      <rect y={120} width={200} height={30} fill="#b8684c" />
      <path d="M50 120h100v-16H50z" fill="#5d7859" />
      <path d="M58 104h86v-14H58z" fill="#d48a78" />
      <path d="M46 90h104V74H46z" fill="#f3db8c" />
      <path d="M62 74h76V60H62z" fill="#6f8ea6" />
      <path d="M70 60c0-14 10-20 20-20s20 6 20 20" fill="#2a211c" />
      <path d="M76 42l-3-8 9 5M104 42l3-8-9 5" fill="#2a211c" />
    </g>
  ),
  lighthouse: (
    <g {...s}>
      <path d="M0 120c30-14 60-20 100-16s70 8 100 0v46H0z" fill="#e8d5ae" />
      <path d="M82 112l8-76h20l8 76z" fill="#fbf6ec" />
      <path d="M85 90h30M88 64h24" stroke="#c4553f" strokeWidth={8} />
      <path d="M82 112l8-76h20l8 76z" fill="none" />
      <path d="M88 36h24v-12H88z" fill="#f3d27a" />
      <path d="M86 24l14-10 14 10z" fill="#c4553f" />
      <path d="M30 112c4-8 4-12 8-18M160 110c4-8 4-12 8-18" fill="none" stroke="#5d7859" />
      <path d="M40 30c8-6 16 2 22-2M140 26c8-6 16 2 22-2" fill="none" />
    </g>
  ),
  coast: (
    <g {...s}>
      <rect y={70} width={200} height={80} fill="#a9c1c8" />
      {[
        [20, 100], [50, 92], [80, 104], [110, 96], [140, 108], [170, 100], [36, 124], [66, 118], [96, 128], [126, 120], [156, 130],
      ].map(([x, y], i) => (
        <path key={i} d={`M${x} ${y}l12-6 12 6v10l-12 6-12-6z`} fill="#7a6e66" />
      ))}
      <path d="M0 70c20-6 40 4 60 0s40-6 60 0 60 2 80-2" fill="none" stroke="#fbf6ec" strokeWidth={3} />
    </g>
  ),
};

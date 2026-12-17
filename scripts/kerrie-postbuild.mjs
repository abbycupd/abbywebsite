/**
 * Runs automatically after `npm run build` (npm "postbuild" hook).
 *
 * The static export writes /kerrie pages as `kerrie/notices.html`, which
 * GitHub Pages serves at /kerrie/notices — the same pattern the portfolio's
 * /notes pages already use. This adds `kerrie/notices/index.html` copies so
 * the trailing-slash form /kerrie/notices/ works too. It only touches files
 * under out/kerrie*, so the public portfolio's output is unchanged.
 */
import { copyFileSync, existsSync, mkdirSync, readdirSync } from "node:fs";
import { join } from "node:path";

const OUT = "out";
const copies = [];

function addIndex(htmlFile, dir) {
  if (!existsSync(htmlFile)) return;
  mkdirSync(dir, { recursive: true });
  copyFileSync(htmlFile, join(dir, "index.html"));
  copies.push(join(dir, "index.html"));
}

addIndex(join(OUT, "kerrie.html"), join(OUT, "kerrie"));
const sub = join(OUT, "kerrie");
if (existsSync(sub)) {
  for (const f of readdirSync(sub)) {
    if (f.endsWith(".html") && f !== "index.html") addIndex(join(sub, f), join(sub, f.slice(0, -5)));
  }
}

console.log(copies.length ? `kerrie-postbuild: added ${copies.length} trailing-slash pages` : "kerrie-postbuild: section not in this build, nothing to do");

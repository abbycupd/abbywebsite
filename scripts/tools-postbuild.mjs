/**
 * Runs after `npm run build`, after kerrie-postbuild.mjs.
 *
 * The static export writes the directory as out/tools.html, but out/tools/
 * is also a folder (QR Studio lives in it), so /tools/ needs its own
 * index.html. This copies tools.html there. It only touches out/tools/.
 */
import { copyFileSync, existsSync, mkdirSync } from "node:fs";

if (!existsSync("out/tools.html")) {
  console.error("tools-postbuild: out/tools.html is missing");
  process.exit(1);
}
mkdirSync("out/tools", { recursive: true });
copyFileSync("out/tools.html", "out/tools/index.html");
console.log("tools-postbuild: added out/tools/index.html");

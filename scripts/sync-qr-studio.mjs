/**
 * Copies QR Studio into public/tools/qr-studio/ from its own repository,
 * which stays the canonical source: https://github.com/abbycupd/qr-studio
 *
 *   node scripts/sync-qr-studio.mjs            # latest main
 *   node scripts/sync-qr-studio.mjs <commit>   # a specific commit or tag
 *
 * Don't edit the copied files by hand: change QR Studio in its own repo,
 * then run this again and commit the result. The app's runtime files are
 * copied byte for byte. Only index.html gets the small site patches below,
 * and the script stops if one no longer applies, so an upstream change
 * can't slip through unnoticed. VERSION.txt records the commit it came from.
 */
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdtempSync, readFileSync, rmSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const REPO = "https://github.com/abbycupd/qr-studio";
const DEST = join("public", "tools", "qr-studio");
const ref = process.argv[2] ?? "main";

// [source file, served name]. LICENSE is served as LICENSE.txt so browsers
// show it instead of downloading an extensionless file.
const FILES = [
  ["index.html", "index.html"],
  ["styles.css", "styles.css"],
  ["app.js", "app.js"],
  ["qr-engine.js", "qr-engine.js"],
  ["LICENSE", "LICENSE.txt"],
  ["THIRD-PARTY.txt", "THIRD-PARTY.txt"],
];

// Site-only changes to index.html: [what upstream has, what the site serves].
const PATCHES = [
  // Use the site's icon; upstream has none, so browsers would request a missing /favicon.ico.
  ['<link rel="stylesheet" href="styles.css">', '<link rel="icon" href="/icon.svg" type="image/svg+xml"><link rel="stylesheet" href="styles.css">'],
  // The "abby / tools" mark goes back to the tools directory.
  ['<a class="brand" href="./">', '<a class="brand" href="/tools/">'],
  // The footer links the source, the licence and the notices.
  [
    '<span><a href="THIRD-PARTY.txt">Third-party notices</a></span>',
    '<span>Free QR codes. Forever. · <a href="https://github.com/abbycupd/qr-studio" target="_blank" rel="noopener">Source on GitHub</a> · <a href="LICENSE.txt">MIT licence</a> · <a href="THIRD-PARTY.txt">Third-party notices</a></span>',
  ],
];

const tmp = mkdtempSync(join(tmpdir(), "qr-studio-"));
try {
  const git = (...args) => execFileSync("git", args, { cwd: tmp, encoding: "utf8" }).trim();
  git("init", "-q");
  git("fetch", "-q", "--depth", "1", REPO, ref);
  git("checkout", "-q", "FETCH_HEAD");
  const commit = git("rev-parse", "HEAD");

  rmSync(DEST, { recursive: true, force: true });
  mkdirSync(DEST, { recursive: true });
  for (const [from, to] of FILES) copyFileSync(join(tmp, from), join(DEST, to));

  const indexPath = join(DEST, "index.html");
  let html = readFileSync(indexPath, "utf8");
  for (const [find, replace] of PATCHES) {
    const count = html.split(find).length - 1;
    if (count !== 1) {
      throw new Error(`index.html patch expected 1 match, found ${count}:\n  ${find}\nUpdate PATCHES in this script.`);
    }
    html = html.replace(find, replace);
  }
  writeFileSync(indexPath, html);

  writeFileSync(
    join(DEST, "VERSION.txt"),
    `QR Studio, copied from ${REPO}\ncommit ${commit}\n\n` +
      "Runtime files, LICENSE (as LICENSE.txt) and THIRD-PARTY.txt are unchanged.\n" +
      "index.html has site-only patches: see scripts/sync-qr-studio.mjs in the website repo.\n",
  );
  console.log(`sync-qr-studio: copied ${commit.slice(0, 7)} to ${DEST}`);
} finally {
  rmSync(tmp, { recursive: true, force: true });
}

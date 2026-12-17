// The build guard in app/kerrie/layout.tsx: /kerrie must be missing from a
// normal production build, and present only with a private database named (or
// as a deliberate local prototype). Builds three times, so it takes a while.
//   node --test scripts/realville-db/guard.test.mjs
// Uses made-up settings; run it with no .env.local present.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";

const PAGES = readdirSync("app/kerrie", { withFileTypes: true }).filter((d) => d.isDirectory() && existsSync(`app/kerrie/${d.name}/page.tsx`)).map((d) => d.name);
const env = { PATH: process.env.PATH, HOME: process.env.HOME, NEXT_TELEMETRY_DISABLED: "1" };
const build = (extra) => execFileSync("npm", ["run", "build"], { env: { ...env, ...extra }, encoding: "utf8", stdio: "pipe" });
const open = (f) => /a little town/.test(readFileSync(f, "utf8")) && !/NEXT_NOT_FOUND|404: This page could not be found/.test(readFileSync(f, "utf8"));
const files = () => ["out/kerrie.html", ...PAGES.map((p) => `out/kerrie/${p}.html`)].filter(existsSync);

test("there's no .env.local to muddy the answer", () => assert.ok(!existsSync(".env.local")));
test("a normal build leaves Realville out", () => {
  build({});
  assert.deepEqual(files().filter(open), []);
});
test("asking for the database without saying which leaves it out too", () => {
  build({ NEXT_PUBLIC_KERRIE_DATA_SOURCE: "supabase" });
  assert.deepEqual(files().filter(open), []);
});
test("with a database named, every page is there, and kept out of search", () => {
  build({ NEXT_PUBLIC_KERRIE_DATA_SOURCE: "supabase", NEXT_PUBLIC_KERRIE_SUPABASE_URL: "https://example.invalid", NEXT_PUBLIC_KERRIE_SUPABASE_ANON_KEY: "made-up" });
  assert.equal(files().filter(open).length, PAGES.length + 1);
  for (const f of files()) assert.match(readFileSync(f, "utf8"), /<meta name="robots" content="noindex/);
  for (const p of PAGES) assert.ok(existsSync(`out/kerrie/${p}/index.html`), `${p} has a trailing-slash copy`);
  for (const f of ["out/sitemap.xml", "out/robots.txt", "out/index.html"]) if (existsSync(f)) assert.doesNotMatch(readFileSync(f, "utf8"), /kerrie|realville/i);
});

#!/usr/bin/env node
/**
 * Builds the private preview of /kerrie/ as a single static page
 * (preview-dist/index.html + app.js + app.css) that runs anywhere, including
 * hosts that only allow relative files and `#hash` routing.
 *
 *   node scripts/kerrie-preview/build.mjs              → preview-dist/   (safe to publish)
 *   node scripts/kerrie-preview/build.mjs --private    → preview-private/ (this computer only)
 *
 * Deliberately dependency-free: TypeScript transpiles each file, PostCSS with
 * Next's bundled CSS-modules plugins scopes the styles exactly as Next would,
 * and a tiny CommonJS loader stitches it together. React comes from
 * node_modules, so nothing loads from a third-party CDN except Google Fonts.
 *
 * The default preview only ever contains the fictional demo data that is
 * committed in app/kerrie/_lib/data/demo-data.ts. It has no access to private
 * data.
 *
 * --private builds the same app.js, then adds private-seed.js, made from the
 * git-ignored private/realville.local.json, as a separate file loaded before
 * it. Our real town lives only in that file and in preview-private/, which is
 * git-ignored too. Never publish preview-private/.
 */
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const ts = require("typescript");
const postcss = require("postcss");
const localByDefault = require("next/dist/compiled/postcss-modules-local-by-default");
const extractImports = require("next/dist/compiled/postcss-modules-extract-imports");
const modulesScope = require("next/dist/compiled/postcss-modules-scope");
const { extractICSS } = require("next/dist/compiled/icss-utils");

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "../..");
const PRIVATE = process.argv.includes("--private");
const OUT = path.join(ROOT, PRIVATE ? "preview-private" : "preview-dist");
const PRIVATE_DATA = path.join(ROOT, "private/realville.local.json");
const NM = path.join(ROOT, "node_modules");

const EMPTY = path.join(HERE, "shims/empty.js");
const ALIAS = {
  "next/link": path.join(HERE, "shims/next-link.tsx"),
  "next/navigation": path.join(HERE, "shims/next-navigation.ts"),
  next: EMPTY,
  "next/font/google": EMPTY,
  react: path.join(NM, "react/cjs/react.production.min.js"),
  "react-dom": path.join(NM, "react-dom/cjs/react-dom.production.min.js"),
  "react-dom/client": path.join(NM, "react-dom/client.js"),
  scheduler: path.join(NM, "scheduler/cjs/scheduler.production.min.js"),
};
const EXTS = [".tsx", ".ts", ".js", ".mjs", "/index.tsx", "/index.ts", "/index.js"];

fs.mkdirSync(path.dirname(EMPTY), { recursive: true });
if (!fs.existsSync(EMPTY)) fs.writeFileSync(EMPTY, "module.exports = {};\n");

function resolve(spec, from) {
  if (ALIAS[spec]) return ALIAS[spec];
  if (spec.startsWith("@/")) spec = path.join(ROOT, spec.slice(2));
  else if (spec.startsWith(".")) spec = path.resolve(path.dirname(from), spec);
  else throw new Error(`Unexpected package "${spec}" imported from ${path.relative(ROOT, from)}. Add it to ALIAS.`);
  if (fs.existsSync(spec) && fs.statSync(spec).isFile()) return spec;
  for (const e of EXTS) if (fs.existsSync(spec + e)) return spec + e;
  throw new Error(`Cannot resolve ${spec} from ${path.relative(ROOT, from)}`);
}

const shortHash = (s) => crypto.createHash("sha1").update(s).digest("base64url").replace(/[-_]/g, "").slice(0, 5);

const modules = new Map(); // file → { id, code, deps: {spec: file} }
const cssChunks = [];

async function load(file) {
  if (modules.has(file)) return modules.get(file);
  const mod = { id: modules.size, code: "", deps: {} };
  modules.set(file, mod);
  const src = fs.readFileSync(file, "utf8");
  let code;

  if (file.endsWith(".css")) {
    if (file.endsWith(".module.css")) {
      const rel = path.relative(ROOT, file);
      const result = await postcss([
        localByDefault({ mode: "local" }),
        extractImports(),
        modulesScope({ generateScopedName: (name) => `k${shortHash(rel)}_${name}` }),
      ]).process(src, { from: file });
      const { icssExports } = extractICSS(result.root, true);
      cssChunks.push(`/* ${rel} */\n${result.root.toString()}`);
      code = `module.exports = { __esModule: true, default: ${JSON.stringify(icssExports)} };`;
    } else {
      cssChunks.push(src);
      code = "module.exports = {};";
    }
  } else if (/\.(tsx?|mjs)$/.test(file)) {
    const out = ts.transpileModule(src, {
      fileName: file,
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2019,
        jsx: ts.JsxEmit.React,
        jsxFactory: "__h",
        jsxFragmentFactory: "__F",
        esModuleInterop: true,
        isolatedModules: true,
      },
    });
    code = out.outputText;
    if (file.endsWith(".tsx")) code = `var __R = require("react"), __h = __R.createElement, __F = __R.Fragment;\n${code}`;
  } else {
    code = src;
  }

  mod.code = code;
  const re = /require\((["'])([^"']+)\1\)/g;
  let m;
  while ((m = re.exec(code))) {
    const spec = m[2];
    if (mod.deps[spec]) continue;
    const target = resolve(spec, file);
    mod.deps[spec] = target;
    await load(target);
  }
  return mod;
}

const entry = path.join(HERE, "entry.tsx");
await load(entry);

let js = `/* Realville private preview. Fictional demo data only. Built ${new Date().toISOString().slice(0, 10)}. */
(function () {
var process = { env: { NODE_ENV: "production" } };
var defs = {}, cache = {};
function req(id) {
  if (cache[id]) return cache[id].exports;
  var module = (cache[id] = { exports: {} });
  var d = defs[id];
  d[0].call(module.exports, module, module.exports, function (spec) {
    var t = d[1][spec];
    if (t === undefined) throw new Error("Missing module " + spec);
    return req(t);
  });
  return module.exports;
}
`;
for (const [file, mod] of modules) {
  const deps = Object.fromEntries(Object.entries(mod.deps).map(([k, v]) => [k, modules.get(v).id]));
  js += `defs[${mod.id}] = [function (module, exports, require) {\n/* ${path.relative(ROOT, file)} */\n${mod.code}\n}, ${JSON.stringify(deps)}];\n`;
}
js += `req(${modules.get(entry).id});\n})();\n`;

const reset = fs.readFileSync(path.join(HERE, "reset.css"), "utf8");
const css = `${reset}\n${cssChunks.join("\n")}\n`;

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, "app.js"), js);
fs.writeFileSync(path.join(OUT, "app.css"), css);
let html = fs.readFileSync(path.join(HERE, "index.html"), "utf8");
if (PRIVATE) {
  if (!fs.existsSync(PRIVATE_DATA)) {
    console.error(`--private needs ${path.relative(ROOT, PRIVATE_DATA)} (git-ignored; see docs/kerrie.md).`);
    process.exit(1);
  }
  const seed = JSON.parse(fs.readFileSync(PRIVATE_DATA, "utf8"));
  if (!seed || typeof seed !== "object" || !seed.collections) throw new Error("private data file needs { label, key, collections }");
  // "<" is escaped so no value can close the script tag early
  fs.writeFileSync(path.join(OUT, "private-seed.js"), `window.__kerrieSeed = ${JSON.stringify(seed).replace(/</g, "\\u003c")};\n`);
  html = html
    .replace(/<meta name="claude:search"[^>]*>\n/, "")
    .replace("<title>Realville preview</title>", "<title>Realville · private</title>")
    .replace('<script src="app.js"></script>', '<script src="private-seed.js"></script>\n<script src="app.js"></script>');
  if (!html.includes("private-seed.js")) throw new Error("index.html changed: couldn't add private-seed.js");
}
if (PRIVATE) {
  // our character sheets, for this computer only
  const art = path.join(ROOT, "private/art");
  fs.mkdirSync(path.join(OUT, "art"), { recursive: true });
  if (fs.existsSync(art)) for (const f of fs.readdirSync(art)) if (/\.(webp|png)$/.test(f)) fs.copyFileSync(path.join(art, f), path.join(OUT, "art", f));
}
fs.writeFileSync(path.join(OUT, "index.html"), html);

const kb = (f) => `${Math.round(fs.statSync(path.join(OUT, f)).size / 1024)} KB`;
console.log(`${path.basename(OUT)}/: ${modules.size} modules · app.js ${kb("app.js")} · app.css ${kb("app.css")}`);

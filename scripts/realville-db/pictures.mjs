#!/usr/bin/env node
// Step 5. Puts our character drawings in the private picture store, signed in
// as one of us. Reads them from private/art. They never go in the repository.
//   node scripts/realville-db/pictures.mjs
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createInterface } from "node:readline";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..");
const FILE = process.argv[2] ?? join(ROOT, "private/realville.local.json");
const stop = (m) => { console.error("STOPPED: " + m); process.exit(1); };

let hidden = false;
const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: process.stdin.isTTY });
const write = rl._writeToOutput?.bind(rl);
rl._writeToOutput = (s) => { if (!hidden) write?.(s); };
const lines = rl[Symbol.asyncIterator]();
const ask = async (q, secret = false) => {
  process.stdout.write(q);
  hidden = secret;
  const { value = "" } = await lines.next();
  hidden = false;
  if (secret) process.stdout.write("\n");
  return value.trim();
};

const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || (await ask("Project URL (Supabase > Settings > API): "))).replace(/\/+$/, "");
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || (await ask("Public anon key (not the service one): "));
if (/^sb_secret/.test(key) || (key.split(".")[1] && Buffer.from(key.split(".")[1], "base64url").toString().includes("service_role"))) stop("that's the secret service key. Use the public anon key.");
const email = await ask("Your Realville login email: ");
const password = await ask("Password (it won't show): ", true);
rl.close();

const call = async (path, init = {}) => {
  const res = await fetch(url + path, { ...init, headers: { apikey: key, "Content-Type": "application/json", ...init.headers } });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) stop(`${path.split("?")[0]}: ${body.message || body.msg || body.error_description || res.status}`);
  return body;
};
const { access_token } = await call("/auth/v1/token?grant_type=password", { method: "POST", body: JSON.stringify({ email, password }) });
const mine = { Authorization: `Bearer ${access_token}` };
const there = new Set((await call("/rest/v1/rv_records?select=id&collection=eq.artwork&deleted_at=is.null", { headers: mine })).map((r) => r.id));

const put = async (file) => {
  if (!file) return "";
  const type = file.endsWith(".webp") ? "webp" : file.endsWith(".png") ? "png" : stop(`${file}: only webp or png`);
  const path = `art/${randomUUID()}.${type}`;
  await call(`/storage/v1/object/realville/${path}`, { method: "POST", body: readFileSync(join(dirname(FILE), file)), headers: { ...mine, "Content-Type": `image/${type}` } });
  return `bucket:${path}`;
};
for (const { id, createdBy, updatedBy, ...art } of JSON.parse(readFileSync(FILE, "utf8")).collections.artwork ?? []) {
  if (there.has(id)) { console.log(`${art.title}: already there, left alone`); continue; }
  const set = { ...art, src: await put(art.src), parts: await put(art.parts) };
  await call("/rest/v1/rpc/rv_save", { method: "POST", headers: mine, body: JSON.stringify({ p_collection: "artwork", p_items: [{ id, set, drop: [], full: true }] }) });
  console.log(`${art.title}: hung up`);
}
await call("/auth/v1/logout?scope=local", { method: "POST", headers: mine });

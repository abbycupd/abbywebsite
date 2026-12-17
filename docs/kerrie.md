# Realville (`/kerrie`)

A private illustrated town inside the portfolio repo. It shares the repo with the portfolio but nothing else: it has its own layout, fonts and CSS Modules, and Tailwind ignores it.

## What keeps it private

| Layer | What it does |
| --- | --- |
| **Database rules** | **This is the actual security.** Everything real lives in Supabase. Postgres refuses every read and write that doesn't come from one of two members, whatever the web page does. Pictures are in a private store under the same rule. |
| Separate logins | Each person has their own email and password. The database signs every record with who wrote it. |
| Build guard | `app/kerrie/layout.tsx` leaves the whole section out of a production build unless it's told to use the private database and which one. |
| Hiding | `noindex`, not linked from the portfolio, and not in the sitemap or `robots.txt`. This only keeps it out of search. It is **not** security. |

The page itself is public: anyone who finds the address gets the sign-in gate. The code behind it can be read by anyone too, so it holds only made-up demo data and generic defaults. The Supabase address and public key are in there as well. They identify the project and open nothing.

### What must never be committed

Real names of places, home addresses, relatives' names, phrases, quotes, photos and character drawings. They belong in the database, or in `/private/` locally, which git ignores.

## Who can do what

It shares the Supabase project that runs the notes. The two don't overlap:

| Signed in as | Realville | Notes drafts and editing |
| --- | --- | --- |
| nobody | nothing | published posts only |
| any other account | nothing | published posts only |
| the notes admin, not a member | nothing | yes |
| a Realville member | yes | published posts only |

- `rv_members` has room for two people, and the website can't write to it.
- Your outfit, cookie score, high scores, ratings, favourite books and songs are yours. The other person can't write them. Scores can't go down.
- In a game by post you can only move on your go, and nobody can rewrite the board.
- A letter can't be changed once it's opened. One marked "not before" a date isn't sent to the other person's browser until that day.
- Only changed fields are sent, and they are merged in the database. Two people editing different parts of one thing both keep their edit. If both change the same field, the later one wins.
- Removing something marks it deleted. Records can't be erased through the website.
- Cookie scores are saved about every ten seconds and on leaving, not per tap.
- Pages look for the other person's changes every 15 seconds while they're open.
- Signing out clears the session and everything fetched, in every tab.

Someone who plays with the browser's own tools can still post a made-up high score under their own name. The database can't tell how a game was played.

## Switching it on

You need Docker Desktop running. Every script asks for what it needs, and none saves a password. Run them from the repo folder, in this order.

1. **Back up.** `bash scripts/realville-db/backup.sh`
   It copies the database to `Realville backups` in your home folder, restores the copy into a throwaway database, and compares every row. Go on only if it says "Good backup".
2. **Add Realville.** `bash scripts/realville-db/apply.sh`
   It refuses to start without a verified backup from the last day. If anything outside Realville would change, it undoes everything.
3. **Make the logins.** In Supabase, open *Authentication > Users > Add user > Create new user*.
   - **Kerrie:** their email, a long temporary password, and tick *Auto Confirm User*. They change the password in the town: key button (top right), then "new password".
   - **Abby:** your Notes login already works here, so you don't need another. If you'd rather keep them apart, add a user with a different email address.
   - Never put either address in the repo.
4. **Hand out the keys.** `bash scripts/realville-db/members.sh`
   It asks for the two addresses, and refuses if Kerrie's login is a Notes administrator.
5. **Move in.** `bash scripts/realville-db/import.sh`, then `node scripts/realville-db/pictures.mjs`
   The first copies `private/realville.local.json` into the database. The second signs in as you and puts the character drawings in the private store. Both leave anything already there alone.
6. **Turn off public sign-ups.** *Authentication > Sign In / Providers > Allow new users to sign up*: off.
   This is one switch for the whole project. The Notes editor has no sign-up page and the newspaper invites its readers, so neither needs it. Users you add by hand still work. A stranger's account could read nothing anyway.
7. **Publish.** In `.github/workflows/deploy-pages.yml`, under the build step's `env`, add `NEXT_PUBLIC_KERRIE_DATA_SOURCE: supabase`. The project address and key are already there. The section appears with the next deploy.
8. **Check it** signed out, as each of you, and on a phone.

### Taking it out again

- **Hide the pages:** remove the line from step 7 and deploy. The data stays.
- **Remove everything:** use the Town Hall's "records" desk to save a copy, then run `supabase/realville-rollback.sql` in the SQL editor. It **deletes everything saved in Realville** and touches nothing else. Delete the `realville` bucket and the two logins in the dashboard.
- **If the whole database were ever damaged:** the backup folder holds `database.dump`, which `pg_restore` reads. Restore into a new project first and look before replacing anything.

### Backing up later

The Town Hall's "records" desk saves everything as one file, and can put back anything that's gone missing. Choose the copy with pictures to include photos and drawings. `backup.sh` can be run at any time and changes nothing.

## Data that is shared between sections

- **Cafés and bakeries** are stored once, in `establishments`. Coffee visits (`coffee` tab) and Bakery List entries (`bakeries` tab) point at one by `establishmentId`. A place on both lists is the same row, so renaming it once renames it everywhere.
- **Dates without a year** are stored as `--MM-DD` (for example `--03-03`), so no year is ever made up. The countdowns skip "the Nth one" for these.
- **A date can appear in the town** (`townSpot`): scratched into a paving slab, or on a plaque on a lamp post. `townLabel` adds a few words such as initials.
- **Buildings** can have an `owner`, a small blue `plaque` (for example "first date"), and `nextTo`, which puts them right beside another building. In the demo, The Snug uses it to sit beside The Grand Old Duke.
- **The entrance sign's population** is the `population` lexicon entry. The dog isn't counted.

## The rooms

| Place | What's in it |
| --- | --- |
| Arcade | Snake, pairs, a daily word, four in a row, noughts and crosses, air hockey, and a shelf of our own game links |
| Pub | Pool (alone, together, or by post) and a nightly quiz that mixes in our own questions |
| Café | Make a Coffee: grind, pull, steam or ice, pour, serve |
| Crumb Works | The cookie clicker. Nothing to do with the Cookie Club, which is for rating real cookies |
| Houses | Decorating, wardrobe, calendar, kitchen, fridge, recipes |
| Surf Shack | Beaches, swims, walks, a passport |
| Library, Travel Agency, Post Office, Radio, Cinema | Books and passages; trips and wishes; letters; songs; films and series |
| Town Hall | Buildings, shop names and descriptions, signs and words, dates, links, pictures, copies of everything |

The rules of every game are plain functions in `_lib/games/`, tested by `node --test scripts/realville-tests/games.test.mjs`.

## How the town is put together

- `_lib/town/engine.ts` moves everyone: walking, following, the dog, buses, trips. It knows nothing about React. A person can already be driven by "remote" input, ready for live multiplayer, but nothing pretends someone is there.
- `_lib/town/plan.ts` lists every destination and lays out the zones. A new building starts there, then gets a drawing in `_components/town/buildings-city.tsx`.
- `_lib/crumbs.ts` is the cookie game's rules.
- Real bus names, numbers and workplaces are lexicon and landmark rows in the private data. The code only knows "Town Bus" and "Coast Coach".

## Running it

- `npm run dev`, then open `http://localhost:3000/kerrie`. This uses demo data in localStorage. Reset it from the key menu.
- `npm run build`: the public portfolio is unchanged, and `/kerrie` exports as a 404. The `postbuild` script adds `kerrie/<page>/index.html` copies so trailing-slash URLs work on GitHub Pages.
- `node scripts/kerrie-preview/build.mjs` writes a standalone preview to `preview-dist/` (git ignores it), using the demo data only. This is the one that may be published.
- `node scripts/kerrie-preview/build.mjs --private` writes `preview-private/` from `private/realville.local.json`, shaped `{ label, key, collections: { <collection>: [rows] } }`. It's for this computer only, so **never publish it**. Serve it with `python3 -m http.server 3412 --bind 127.0.0.1 --directory preview-private`. Its edits stay in that browser and don't reach the database.

## Checks before any deploy

- `npx tsc --noEmit` and `npx next lint --dir app/kerrie` pass.
- `node --test scripts/realville-tests/games.test.mjs` and `node --test scripts/realville-db/guard.test.mjs` pass.
- The portfolio's own pages are the same before and after.
- No real names, addresses, places or phrases in `out/` or in any committed file.

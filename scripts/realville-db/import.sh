#!/usr/bin/env bash
# Step 4. Copies our real town from private/realville.local.json into the
# private database. Anything already there is left alone, so it's safe to run
# twice. Character drawings go up separately, with pictures.mjs.
source "$(dirname "$0")/lib.sh"
FILE="${1:-$ROOT/private/realville.local.json}"
[ -f "$FILE" ] || die "can't find $FILE"
connect
node "$HERE/seed-sql.mjs" "$FILE" | live -At || die "nothing has been changed: it was all undone."

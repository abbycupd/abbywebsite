#!/usr/bin/env bash
# Step 1. Copies the whole Notes database to this computer, then proves the copy
# works by restoring it into a throwaway database and comparing every row.
# Reads only: nothing in the live database changes.
#
# The copy holds logins and private writing. It goes in "Realville backups" in
# your home folder, readable only by you. Don't put it in the repository.
# Picture files aren't in it (a database copy only lists them). Nothing here
# changes or removes a picture that's already there.
source "$(dirname "$0")/lib.sh"
connect
umask 077
DIR="$BACKUPS/$(date +%Y-%m-%d_%H%M%S)"; mkdir -p "$DIR"
echo "Copying…"
quick -Atc "$FINGERPRINT" > "$DIR/live.txt"
tools pg_dump "$RV_DB_URL" -Fc --schema=public --schema=auth --schema=storage </dev/null > "$DIR/database.dump" || die "the copy failed. Nothing has been changed."
live -At -F ' | ' < "$ROOT/supabase/realville-check.sql" > "$DIR/what-was-there.txt"

echo "Restoring it into a throwaway database to check it…"
T="rv-restore-check-$$"
trap 'docker rm -f "$T" >/dev/null 2>&1 || true' EXIT
docker run -d --name "$T" -e POSTGRES_PASSWORD=throwaway "$IMAGE" >/dev/null
for _ in $(seq 120); do docker logs "$T" 2>&1 | grep -q "init process complete" && docker exec "$T" psql -U supabase_admin -h 127.0.0.1 -d postgres -c 'select 1' >/dev/null 2>&1 && break; sleep 1; done
in_t() { docker exec -i -e PGPASSWORD=throwaway -e PGTZ=UTC "$T" "$@"; }
in_t psql -X -q -U supabase_admin -h 127.0.0.1 -d postgres -c 'create database restored' >/dev/null
in_t psql -X -q -U supabase_admin -h 127.0.0.1 -d restored -c 'drop schema public cascade; create schema extensions; create extension pgcrypto schema extensions; create extension "uuid-ossp" schema extensions;' >/dev/null 2>&1
in_t pg_restore -U supabase_admin -h 127.0.0.1 -d restored --no-owner < "$DIR/database.dump" 2> "$DIR/restore.log" || true
in_t psql -X -q -U supabase_admin -h 127.0.0.1 -d restored -Atc "$FINGERPRINT" > "$DIR/restored.txt"

if [ -s "$DIR/live.txt" ] && diff "$DIR/live.txt" "$DIR/restored.txt" > "$DIR/differences.txt"; then
  rm "$DIR/differences.txt"; date > "$DIR/VERIFIED"
  sed -E 's/ rows .*/ rows, identical/' "$DIR/live.txt"
  echo; echo "Good backup: every row came back the same. It's in: $DIR"
else
  die "the restored copy doesn't match. If somebody was editing a note, run this again. Otherwise look at $DIR/differences.txt and restore.log. Don't go on to step 2."
fi

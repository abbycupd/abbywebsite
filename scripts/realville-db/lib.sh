# Shared by the scripts in this folder. Not run on its own.
# The database tools come from Supabase's own Postgres image, so only Docker is needed.
set -euo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$(cd "$HERE/../.." && pwd)"
IMAGE="${RV_PG_IMAGE:-public.ecr.aws/supabase/postgres:17.12.0.006}"
BACKUPS="${RV_BACKUPS:-$HOME/Realville backups}"
NET=(); [ -n "${RV_DOCKER_NET:-}" ] && NET=(--network "$RV_DOCKER_NET") # only for testing on this computer

die() { echo "STOPPED: $*" >&2; exit 1; }
docker info >/dev/null 2>&1 || die "Docker isn't running. Open Docker Desktop and try again."

# Asks for the connection details. The password isn't shown, saved, or put on a command line.
connect() {
  if [ -z "${RV_DB_URL:-}" ]; then
    echo "In Supabase: open the Notes project, press Connect, and copy the Session pooler address."
    echo "Leave [YOUR-PASSWORD] as it is. You'll be asked for the password separately."
    read -r -p "Address: " RV_DB_URL
  fi
  RV_DB_URL="${RV_DB_URL//:\[YOUR-PASSWORD\]/}"
  case "$RV_DB_URL" in postgres://*|postgresql://*) ;; *) die "that doesn't look like a database address" ;; esac
  if [[ "$RV_DB_URL" =~ ://[^/@]*:[^/@]*@ ]]; then die "take the password out of the address; it's asked for separately"; fi
  case "$RV_DB_URL" in *:6543/*) die "that's the Transaction pooler (port 6543). Use the Session pooler (port 5432)." ;; esac
  case "$RV_DB_URL" in *sslmode=*) ;; *\?*) RV_DB_URL="$RV_DB_URL&sslmode=require" ;; *) RV_DB_URL="$RV_DB_URL?sslmode=require" ;; esac
  if [ -z "${PGPASSWORD:-}" ]; then read -r -s -p "Database password (it won't show): " PGPASSWORD; echo; fi
  export PGPASSWORD
  quick -Atc "select 1" >/dev/null || die "couldn't connect. Nothing has been changed."
  [ "$(quick -Atc "select to_regclass('public.journal_posts') is not null and to_regclass('public.profiles') is not null")" = t ] \
    || die "this isn't the Notes project: it has no journal_posts table. Nothing has been changed."
}

tools() { docker run --rm -i ${NET[@]+"${NET[@]}"} -e PGPASSWORD -e PGTZ=UTC --entrypoint "$1" "$IMAGE" "${@:2}"; }
live() { tools psql "$RV_DB_URL" -X -q -v ON_ERROR_STOP=1 "$@"; }
quick() { live "$@" </dev/null; } # for one-line questions: mustn't swallow what's being typed

# One line per table: how many rows, and a fingerprint of everything in them.
FINGERPRINT="select n || ' ' || (xpath('/row/c/text()', query_to_xml('select count(*) || '' rows '' || coalesce(md5(string_agg(md5(t::text), '''' order by md5(t::text))), ''empty'') as c from ' || n || ' t', false, true, '')))[1]::text
from (select format('%I.%I', schemaname, tablename) as n from pg_tables
  where schemaname = 'public' or (schemaname, tablename) in (('auth', 'users'), ('auth', 'identities'), ('storage', 'buckets'), ('storage', 'objects'))) x order by n"

newest_backup() { ls -1d "$BACKUPS"/*/ 2>/dev/null | sort | tail -1 || true; }

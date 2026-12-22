#!/usr/bin/env bash
# The one command for "done": the four CI steps, lint/test/typecheck side by side, then the
# build (which writes .next/types, so it can't overlap the typecheck).
# Always runs on the local database, whatever the shell exports (ERR-ENV-002).
set -uo pipefail
cd "$(dirname "$0")/.."

export DATABASE_URL="postgresql://digynotes:digynotes_secret@localhost:5432/digynotes"
export NEXTAUTH_URL="http://localhost:4300"
export NEXT_PUBLIC_SITE_URL="http://localhost:4300"
export NEXTAUTH_SECRET="local-check-secret-32-characters-min"

logs="$(mktemp -d)"
failed=0

report() {
  if [ "$2" -eq 0 ]; then
    echo "✓ $1"
  else
    echo "✗ $1"
    tail -n 40 "$logs/$1.log"
    failed=1
  fi
}

names=(lint test typecheck)
pids=()
for name in "${names[@]}"; do
  npm run "$name" >"$logs/$name.log" 2>&1 &
  pids+=($!)
done
for i in "${!names[@]}"; do
  wait "${pids[$i]}"
  report "${names[$i]}" $?
done

npm run build >"$logs/build.log" 2>&1
report build $?

exit "$failed"

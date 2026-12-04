#!/usr/bin/env bash
# Full local QA run (sequential — browser suites must not run concurrently under software WebGL).
#   bash scripts/run-all-tests.sh            → logs in scripts/raw/qa/, summary in scripts/raw/qa/SUMMARY.txt
# Requires a running local database and TEST_ADMIN_EMAIL / TEST_ADMIN_PASSWORD (env or .devdb/credentials.local).
cd "$(dirname "$0")/.."
OUT=scripts/raw/qa
rm -rf "$OUT" && mkdir -p "$OUT"
SUMMARY="$OUT/SUMMARY.txt"
: > "$SUMMARY"
PORT=3200
BASE="http://localhost:$PORT"

stop_servers() {
  if command -v powershell >/dev/null 2>&1; then
    powershell -NoProfile -Command "Get-CimInstance Win32_Process -Filter \"Name='node.exe'\" | Where-Object { \$_.CommandLine -match 'next.+(start|dev) -p (3200|3300|3400)' } | ForEach-Object { Stop-Process -Id \$_.ProcessId -Force }" >/dev/null 2>&1
  else
    pkill -f "next (start|dev) -p (3200|3300|3400)" 2>/dev/null
  fi
}
step() { # name, command...
  local name="$1"; shift
  local log="$OUT/$name.log"
  local t0=$(date +%s)
  "$@" > "$log" 2>&1
  local code=$?
  local tail=$(grep -E "passed|PASS  every|✓ |problems|error" "$log" | tail -1)
  printf "%-18s exit=%-3s %4ss  %s\n" "$name" "$code" "$(( $(date +%s) - t0 ))" "$tail" | tee -a "$SUMMARY"
}
start_prod() {
  node node_modules/next/dist/bin/next start -p $PORT > "$OUT/server-prod.log" 2>&1 &
  for i in $(seq 1 60); do curl -s -o /dev/null "$BASE/robots.txt" && return 0; sleep 1; done
  echo "server did not start" | tee -a "$SUMMARY"
}

stop_servers
step typecheck npm run typecheck
step lint npm run lint
step db-sql npm run db:sql
step build npm run build
step curve-unit npx tsx scripts/curve-test.ts
step sanitize-unit npx tsx --conditions=react-server scripts/sanitize-test.ts
step authz-audit node scripts/authz-audit.mjs
step db-crud npm run db:test
step integration node scripts/integration-test.mjs
start_prod
step admin node scripts/admin-test.mjs "$BASE"
step smoke node scripts/smoke.mjs "$BASE"
step responsive node scripts/responsive.mjs "$BASE"
step flows node scripts/flows.mjs "$BASE"
step final-checks node scripts/final-checks.mjs "$BASE"
step map-health node scripts/map-health-test.mjs "$BASE"
step final-content node scripts/final-content-test.mjs "$BASE"
step screenshots node scripts/screens.mjs "$BASE"
step perf node scripts/perf.mjs "$BASE"
stop_servers
# development mode (dev server log kept outside the project so the file watcher isn't triggered)
DEVLOG="${TMPDIR:-${TEMP:-/tmp}}/gharo-dev-3400.log"
npx next dev -p 3400 > "$DEVLOG" 2>&1 &
for i in $(seq 1 90); do curl -s -o /dev/null "http://localhost:3400/robots.txt" && break; sleep 2; done
step dev-mode node scripts/dev-check.mjs http://localhost:3400
stop_servers
echo "done" >> "$SUMMARY"

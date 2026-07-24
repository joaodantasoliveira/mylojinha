#!/usr/bin/env bash
set -euo pipefail

LOG_FILE="${TMPDIR:-/tmp}/next-dev.log"

# Free port 3000 if something is already listening there (cross-platform, no lsof dependency).
npx --yes kill-port 3000 >/dev/null 2>&1 || true

echo "Starting Next.js dev server..."
npm run dev > "$LOG_FILE" 2>&1 &
SERVER_PID=$!
trap 'kill $SERVER_PID 2>/dev/null || true' EXIT

# Wait for server to be ready (max ~30s)
for i in $(seq 1 30); do
  if curl -sf http://localhost:3000/api/dev/settings-test > /dev/null 2>&1; then
    break
  fi
  sleep 1
done

echo "Baseline read:"
BASELINE=$(curl -sf http://localhost:3000/api/dev/settings-test)
echo "$BASELINE"

NEW_VALUE="#00ff00-test-$(date +%s)"
echo "Writing new value for theme.primaryColor -> $NEW_VALUE"
curl -sf -X POST http://localhost:3000/api/dev/settings-test \
  -H "Content-Type: application/json" \
  -d "{\"theme.primaryColor\": \"$NEW_VALUE\"}" > /dev/null

echo "Re-reading after write + revalidateTag:"
AFTER=$(curl -sf http://localhost:3000/api/dev/settings-test)
echo "$AFTER"

if echo "$AFTER" | grep -q "$NEW_VALUE"; then
  echo "PASS: cache reflected the update immediately after revalidateTag"
  exit 0
else
  echo "FAIL: updated value not visible in subsequent read"
  cat "$LOG_FILE" || true
  exit 1
fi

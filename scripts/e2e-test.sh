#!/usr/bin/env bash
set -euo pipefail

BASE="${BASE:-http://localhost:4000/api/v1}"
API_KEY="${API_KEY:-tf_demo_key_replace_in_production_abc123xyz}"

echo "========================================"
echo " TraceForge E2E Test"
echo " Base: $BASE"
echo "========================================"

echo ""
echo "1. Health"
STATUS=$(curl -sf "$BASE/health" | jq -r .status)
DB=$(curl -sf "$BASE/health" | jq -r .database)
echo "   status=$STATUS  database=$DB"
[[ "$STATUS" == "ok" ]] || { echo "FAIL: health not ok"; exit 1; }

echo ""
echo "2. Login"
TOKEN=$(curl -sf -X POST "$BASE/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@traceforge.dev","password":"TraceForge2026!"}' \
  | jq -r .accessToken)
[[ -n "$TOKEN" && "$TOKEN" != "null" ]] || { echo "FAIL: no token"; exit 1; }
echo "   Token acquired (${#TOKEN} chars)"

echo ""
echo "3. Me"
EMAIL=$(curl -sf "$BASE/auth/me" -H "Authorization: Bearer $TOKEN" | jq -r .email)
echo "   email=$EMAIL"

echo ""
echo "4. Ingest trace"
if command -v uuidgen >/dev/null 2>&1; then
  TRACE_ID=$(uuidgen)
else
  TRACE_ID=$(cat /proc/sys/kernel/random/uuid 2>/dev/null || echo "test-$(date +%s)-$RANDOM")
fi

TRACE_RESP=$(curl -sf -X POST "$BASE/traces" \
  -H "Content-Type: application/json" \
  -H "X-API-Key: $API_KEY" \
  -d "{
    \"traceId\": \"$TRACE_ID\",
    \"prompt\": \"E2E test: What is observability?\",
    \"completion\": \"Observability is the ability to measure the internal state of a system from its outputs.\",
    \"model\": \"gemini-2.0-flash\",
    \"provider\": \"gemini\",
    \"status\": \"success\",
    \"latencyMs\": 640,
    \"inputTokens\": 80,
    \"outputTokens\": 40,
    \"costUsd\": 0.000018,
    \"tags\": [\"e2e\", \"manual\"],
    \"promptVersion\": \"system-rag@v2\",
    \"metadata\": { \"source\": \"e2e-script\" }
  }")
TRACE_DB_ID=$(echo "$TRACE_RESP" | jq -r .id)
echo "   Created trace id=$TRACE_DB_ID  traceId=$TRACE_ID"

echo ""
echo "5. Idempotency (same traceId)"
TRACE_RESP2=$(curl -sf -X POST "$BASE/traces" \
  -H "Content-Type: application/json" \
  -H "X-API-Key: $API_KEY" \
  -d "{
    \"traceId\": \"$TRACE_ID\",
    \"prompt\": \"should be ignored\",
    \"model\": \"gemini-2.0-flash\",
    \"provider\": \"gemini\"
  }")
ID2=$(echo "$TRACE_RESP2" | jq -r .id)
[[ "$ID2" == "$TRACE_DB_ID" ]] || { echo "FAIL: idempotency broken"; exit 1; }
echo "   Same id returned → idempotent OK"

echo ""
echo "6. List traces (tag=e2e)"
TOTAL=$(curl -sf "$BASE/traces?tag=e2e&limit=5" \
  -H "Authorization: Bearer $TOKEN" | jq -r .total)
echo "   total with tag=e2e → $TOTAL"
[[ "$TOTAL" -ge 1 ]] || { echo "FAIL: expected at least 1"; exit 1; }

echo ""
echo "7. Stats"
curl -sf "$BASE/traces/stats" -H "Authorization: Bearer $TOKEN" \
  | jq '{totalTraces, successRate, p50LatencyMs, p95LatencyMs, totalCostUsd}'

echo ""
echo "8. Metrics overview"
curl -sf "$BASE/metrics/overview" -H "Authorization: Bearer $TOKEN" \
  | jq '{totalTraces, p50LatencyMs, p95LatencyMs}'

echo ""
echo "9. Prompts"
PROMPT_COUNT=$(curl -sf "$BASE/prompts" -H "Authorization: Bearer $TOKEN" | jq 'length')
echo "   prompt versions: $PROMPT_COUNT"

echo ""
echo "10. Datasets"
DS_COUNT=$(curl -sf "$BASE/evaluations/datasets" -H "Authorization: Bearer $TOKEN" | jq 'length')
echo "   datasets: $DS_COUNT"

echo ""
echo "11. Evaluation runs"
RUN_COUNT=$(curl -sf "$BASE/evaluations/runs" -H "Authorization: Bearer $TOKEN" | jq 'length')
echo "   runs: $RUN_COUNT"

echo ""
echo "========================================"
echo " ✅ All E2E checks passed"
echo "========================================"
echo ""
echo "Next:"
echo "  • Open Swagger:  http://localhost:4000/api"
echo "  • Open Dashboard: http://localhost:3000"
echo "  • Login: admin@traceforge.dev / TraceForge2026!"

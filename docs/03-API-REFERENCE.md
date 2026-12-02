# TraceForge — Complete API Reference

**Base URL:** `http://localhost:4000/api/v1`  
**Swagger UI:** `http://localhost:4000/api`

---

## Authentication Summary

| Endpoint group | Auth required | Header |
|----------------|---------------|--------|
| `POST /auth/register`, `POST /auth/login` | None | — |
| `POST /traces` (ingestion) | API Key | `X-API-Key: tf_...` |
| All other endpoints | JWT | `Authorization: Bearer <token>` |
| `GET /health` | None | — |

---

## 1. Health

### `GET /health`

No auth. Returns DB connectivity status.

```bash
curl -s http://localhost:4000/api/v1/health | jq
```

**Expected response**
```json
{
  "status": "ok",
  "service": "traceforge-api",
  "timestamp": "2026-12-02T13:00:00.000Z",
  "database": "up"
}
```

---

## 2. Auth

### `POST /auth/register`

```bash
curl -s -X POST http://localhost:4000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "you@example.com",
    "password": "YourSecurePass123!",
    "name": "Your Name"
  }' | jq
```

**Response**
```json
{
  "user": { "id": "...", "email": "...", "name": "..." },
  "accessToken": "eyJ...",
  "apiKey": "tf_..."
}
```

### `POST /auth/login`

```bash
# Seeded demo user
curl -s -X POST http://localhost:4000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@traceforge.dev",
    "password": "TraceForge2026!"
  }' | jq
```

Save the token:
```bash
export TOKEN=$(curl -s -X POST http://localhost:4000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@traceforge.dev","password":"TraceForge2026!"}' \
  | jq -r '.accessToken')

echo $TOKEN
```

### `GET /auth/me`

```bash
curl -s http://localhost:4000/api/v1/auth/me \
  -H "Authorization: Bearer $TOKEN" | jq
```

### `POST /auth/api-keys` — create new API key

```bash
curl -s -X POST http://localhost:4000/api/v1/auth/api-keys \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name": "agentforge-prod"}' | jq
```

### `GET /auth/api-keys` — list keys

```bash
curl -s http://localhost:4000/api/v1/auth/api-keys \
  -H "Authorization: Bearer $TOKEN" | jq
```

**Seeded demo API key (from seed):**
```bash
export API_KEY="tf_demo_key_replace_in_production_abc123xyz"
```

---

## 3. Traces

### `POST /traces` — ingest a trace (API Key)

```bash
curl -s -X POST http://localhost:4000/api/v1/traces \
  -H "Content-Type: application/json" \
  -H "X-API-Key: $API_KEY" \
  -d '{
    "traceId": "'$(uuidgen || cat /proc/sys/kernel/random/uuid)'",
    "prompt": "What is the difference between RAG and fine-tuning?",
    "completion": "RAG retrieves external knowledge at query time...",
    "model": "gemini-2.0-flash",
    "provider": "gemini",
    "status": "success",
    "latencyMs": 780,
    "inputTokens": 320,
    "outputTokens": 150,
    "costUsd": 0.00007,
    "toolCalls": [
      {
        "name": "search_docs",
        "arguments": { "query": "RAG vs fine-tuning" },
        "result": "3 documents",
        "latencyMs": 42
      }
    ],
    "tags": ["rag", "production", "manual-test"],
    "promptVersion": "system-rag@v2",
    "sessionId": "sess_test_001",
    "metadata": { "source": "curl-test" }
  }' | jq
```

**Idempotency test** — send the same `traceId` twice; second call returns the existing record without creating a duplicate.

### `GET /traces` — list & filter (JWT)

```bash
# All recent
curl -s "http://localhost:4000/api/v1/traces?limit=10" \
  -H "Authorization: Bearer $TOKEN" | jq

# Filter by model
curl -s "http://localhost:4000/api/v1/traces?model=gemini-2.0-flash&limit=5" \
  -H "Authorization: Bearer $TOKEN" | jq

# Filter by tag
curl -s "http://localhost:4000/api/v1/traces?tag=rag&limit=5" \
  -H "Authorization: Bearer $TOKEN" | jq

# Filter by latency range
curl -s "http://localhost:4000/api/v1/traces?minLatency=500&maxLatency=1500&limit=5" \
  -H "Authorization: Bearer $TOKEN" | jq

# Filter by status
curl -s "http://localhost:4000/api/v1/traces?status=error" \
  -H "Authorization: Bearer $TOKEN" | jq
```

### `GET /traces/stats` — aggregate stats (JWT)

```bash
curl -s http://localhost:4000/api/v1/traces/stats \
  -H "Authorization: Bearer $TOKEN" | jq
```

**Example response**
```json
{
  "totalTraces": 41,
  "successRate": 90.24,
  "avgLatencyMs": 1124,
  "p50LatencyMs": 980,
  "p95LatencyMs": 1890,
  "totalCostUsd": 0.004512,
  "totalTokens": 28400,
  "byModel": {
    "gemini-2.0-flash": { "count": 14, "cost": 0.0012, "avgLatency": 720 },
    "llama-3.1-70b": { "count": 13, "cost": 0.0021, "avgLatency": 1100 }
  },
  "byProvider": { ... }
}
```

### `GET /traces/:id` — single trace (JWT)

```bash
# Use either internal id or client traceId
curl -s http://localhost:4000/api/v1/traces/<id-or-traceId> \
  -H "Authorization: Bearer $TOKEN" | jq
```

---

## 4. Metrics (Dashboard)

### `GET /metrics/overview`

Same data as `/traces/stats` (convenience endpoint for the UI).

```bash
curl -s http://localhost:4000/api/v1/metrics/overview \
  -H "Authorization: Bearer $TOKEN" | jq
```

Optional date range:
```bash
curl -s "http://localhost:4000/api/v1/metrics/overview?from=2026-12-01&to=2026-12-03" \
  -H "Authorization: Bearer $TOKEN" | jq
```

---

## 5. Prompts

### `POST /prompts` — register a prompt version

```bash
curl -s -X POST http://localhost:4000/api/v1/prompts \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "system-rag",
    "version": "v3",
    "template": "You are a precise assistant. Use ONLY the provided context. If unsure, say so.",
    "description": "Even stricter version",
    "tags": ["rag", "production"]
  }' | jq
```

### `GET /prompts`

```bash
curl -s http://localhost:4000/api/v1/prompts \
  -H "Authorization: Bearer $TOKEN" | jq

# Filter by name
curl -s "http://localhost:4000/api/v1/prompts?name=system-rag" \
  -H "Authorization: Bearer $TOKEN" | jq
```

### `GET /prompts/compare/:name`

```bash
curl -s http://localhost:4000/api/v1/prompts/compare/system-rag \
  -H "Authorization: Bearer $TOKEN" | jq
```

### `GET /prompts/:id`

```bash
curl -s http://localhost:4000/api/v1/prompts/<id> \
  -H "Authorization: Bearer $TOKEN" | jq
```

---

## 6. Evaluations

### `POST /evaluations/datasets`

```bash
curl -s -X POST http://localhost:4000/api/v1/evaluations/datasets \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "My Custom Golden Set",
    "description": "Questions for testing RAG quality"
  }' | jq
```

Save the dataset id:
```bash
export DATASET_ID="<id from response>"
```

### `GET /evaluations/datasets`

```bash
curl -s http://localhost:4000/api/v1/evaluations/datasets \
  -H "Authorization: Bearer $TOKEN" | jq
```

### `GET /evaluations/datasets/:id`

```bash
curl -s http://localhost:4000/api/v1/evaluations/datasets/$DATASET_ID \
  -H "Authorization: Bearer $TOKEN" | jq
```

### `POST /evaluations/datasets/:id/items`

```bash
curl -s -X POST http://localhost:4000/api/v1/evaluations/datasets/$DATASET_ID/items \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "question": "What is vector search?",
    "context": "Vector search finds similar items using embeddings and approximate nearest neighbor indexes such as HNSW.",
    "answer": "Vector search retrieves similar items by comparing embedding vectors, often with HNSW or IVF indexes."
  }' | jq
```

### `POST /evaluations/runs` — create & execute a run

```bash
curl -s -X POST http://localhost:4000/api/v1/evaluations/runs \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "datasetId": "'$DATASET_ID'",
    "name": "gemini-2.0-flash baseline",
    "model": "gemini-2.0-flash",
    "provider": "gemini",
    "promptVersion": "system-rag@v2"
  }' | jq
```

(If you omit `generatedAnswers`, the service uses placeholders so you can still see the metric pipeline.)

### `GET /evaluations/runs`

```bash
curl -s http://localhost:4000/api/v1/evaluations/runs \
  -H "Authorization: Bearer $TOKEN" | jq
```

### `GET /evaluations/runs/:id`

```bash
curl -s http://localhost:4000/api/v1/evaluations/runs/<run-id> \
  -H "Authorization: Bearer $TOKEN" | jq
```

---

## 7. Quick End-to-End Test Script

Save as `scripts/e2e-test.sh` and run after the API is up:

```bash
#!/usr/bin/env bash
set -e

BASE=http://localhost:4000/api/v1
API_KEY="tf_demo_key_replace_in_production_abc123xyz"

echo "1. Health"
curl -sf $BASE/health | jq -r .status

echo "2. Login"
TOKEN=$(curl -sf -X POST $BASE/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@traceforge.dev","password":"TraceForge2026!"}' \
  | jq -r .accessToken)
echo "Token acquired"

echo "3. Ingest trace"
TRACE_ID=$(cat /proc/sys/kernel/random/uuid 2>/dev/null || uuidgen)
curl -sf -X POST $BASE/traces \
  -H "Content-Type: application/json" \
  -H "X-API-Key: $API_KEY" \
  -d "{
    \"traceId\": \"$TRACE_ID\",
    \"prompt\": \"E2E test prompt\",
    \"completion\": \"E2E test completion\",
    \"model\": \"gemini-2.0-flash\",
    \"provider\": \"gemini\",
    \"latencyMs\": 500,
    \"inputTokens\": 100,
    \"outputTokens\": 50,
    \"costUsd\": 0.00002,
    \"tags\": [\"e2e\"]
  }" | jq -r .id

echo "4. List traces"
curl -sf "$BASE/traces?tag=e2e&limit=3" \
  -H "Authorization: Bearer $TOKEN" | jq '.total'

echo "5. Stats"
curl -sf $BASE/traces/stats \
  -H "Authorization: Bearer $TOKEN" | jq '{totalTraces, p50LatencyMs, p95LatencyMs, totalCostUsd}'

echo "6. Datasets"
curl -sf $BASE/evaluations/datasets \
  -H "Authorization: Bearer $TOKEN" | jq 'length'

echo "7. Runs"
curl -sf $BASE/evaluations/runs \
  -H "Authorization: Bearer $TOKEN" | jq 'length'

echo "✅ All basic checks passed"
```

```bash
chmod +x scripts/e2e-test.sh
./scripts/e2e-test.sh
```

---

## 8. Error Responses

| Status | Meaning |
|--------|---------|
| 400 | Validation error (missing/invalid fields) |
| 401 | Missing / invalid JWT or API key |
| 404 | Resource not found |
| 409 | Conflict (e.g. email already registered, prompt version exists) |
| 429 | Rate limit (throttler) |

Example validation error:
```json
{
  "statusCode": 400,
  "message": ["model must be a string", "prompt should not be empty"],
  "error": "Bad Request"
}
```

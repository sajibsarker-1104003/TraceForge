# TraceForge — Full Testing Checklist

Use this after `npm run start:dev` is running and seed has completed.

---

## Prerequisites

```bash
# API running on :4000
curl -s http://localhost:4000/api/v1/health

# Variables
export BASE=http://localhost:4000/api/v1
export API_KEY=tf_demo_key_replace_in_production_abc123xyz

export TOKEN=$(curl -s -X POST $BASE/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@traceforge.dev","password":"TraceForge2026!"}' \
  | jq -r .accessToken)
```

---

## Checklist

### A. Health & Auth

| # | Test | Command / Action | Expected |
|---|------|------------------|----------|
| A1 | Health | `curl $BASE/health` | `"status": "ok"`, `"database": "up"` |
| A2 | Login | POST `/auth/login` with seeded credentials | `accessToken` returned |
| A3 | Me | GET `/auth/me` with Bearer | user email `admin@traceforge.dev` |
| A4 | Invalid login | wrong password | 401 |
| A5 | Create API key | POST `/auth/api-keys` | new `tf_...` key |
| A6 | List API keys | GET `/auth/api-keys` | at least the demo key |

### B. Trace Ingestion

| # | Test | Expected |
|---|------|----------|
| B1 | POST valid trace with `$API_KEY` | 201 / object with `id` |
| B2 | POST same `traceId` again | same record (idempotent) |
| B3 | POST without `X-API-Key` | 401 |
| B4 | POST missing required fields | 400 validation error |
| B5 | POST with toolCalls + tags + metadata | stored correctly |

### C. Trace Query

| # | Test | Expected |
|---|------|----------|
| C1 | GET `/traces` | list + `total` > 0 (seed data) |
| C2 | Filter `?model=gemini-2.0-flash` | only that model |
| C3 | Filter `?tag=rag` | only tagged traces |
| C4 | Filter `?status=error` | only errors |
| C5 | Filter `?minLatency=1000` | only slower traces |
| C6 | GET `/traces/:id` | full detail including toolCalls |
| C7 | GET unknown id | 404 |

### D. Stats / Metrics

| # | Test | Expected |
|---|------|----------|
| D1 | GET `/traces/stats` | totalTraces, p50, p95, totalCostUsd, byModel |
| D2 | GET `/metrics/overview` | same shape as stats |
| D3 | Numbers make sense | p50 ≤ p95, successRate between 0–100 |

### E. Prompts

| # | Test | Expected |
|---|------|----------|
| E1 | GET `/prompts` | seeded `system-rag` v1 + v2 |
| E2 | POST new version `v3` | created |
| E3 | POST same name+version again | 409 Conflict |
| E4 | GET `/prompts/compare/system-rag` | versions + usage stats |

### F. Evaluations

| # | Test | Expected |
|---|------|----------|
| F1 | GET `/evaluations/datasets` | at least “RAG Golden Set v1” |
| F2 | GET dataset by id | items present |
| F3 | POST new dataset | created |
| F4 | POST item to dataset | created |
| F5 | POST evaluation run | status `completed`, results with avgFaithfulness etc. |
| F6 | GET `/evaluations/runs` | list includes new run |
| F7 | GET run by id | itemResults array |

### G. Dashboard (Browser)

| # | Test | Expected |
|---|------|----------|
| G1 | Open http://localhost:3000 | login form |
| G2 | Login with seeded credentials | Overview tab loads |
| G3 | Overview cards | Total Traces, p50/p95, Cost, Success Rate |
| G4 | Traces tab | table with seeded + manual traces |
| G5 | Evals tab | evaluation runs visible |
| G6 | Logout | back to login |

### H. Integration (optional but high value)

| # | Test | Expected |
|---|------|----------|
| H1 | From AgentForge, POST a real trace | appears in dashboard within seconds |
| H2 | From nest-rag-service, log a RAG call | tags + promptVersion visible |
| H3 | Run evaluation with real generated answers | meaningful metric scores |

---

## Pass Criteria for Portfolio Demo

- [ ] Health returns `ok`
- [ ] Login works
- [ ] At least one manual trace ingested
- [ ] Stats show non-zero numbers
- [ ] One evaluation run completed with scores
- [ ] Dashboard shows the same data
- [ ] Swagger at `/api` loads and “Try it out” works for at least 3 endpoints

---

## Common Failures & Fixes

| Symptom | Likely cause | Fix |
|---------|--------------|-----|
| `ECONNREFUSED 5432/5433/15432` | Wrong port in `.env` | Match `docker-compose.yml` port |
| `401` on `/traces` | Missing or wrong API key | Use seeded key or create new one |
| `401` on other routes | Expired / missing JWT | Re-login and export `$TOKEN` |
| Prisma migrate fails | DB not ready | `docker compose ps` + wait for healthy |
| Dashboard empty | Token not stored or CORS | Check browser console + `NEXT_PUBLIC_API_URL` |

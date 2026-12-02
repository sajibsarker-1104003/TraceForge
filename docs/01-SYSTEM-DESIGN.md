# TraceForge — System Design (A–Z)

**Version:** 1.0  
**Author:** Portfolio project for Backend / AI Platform engineering  
**Stack:** NestJS · PostgreSQL · Prisma · Next.js · Docker

---

## 1. Problem Statement

LLM / Agent / RAG systems in production fail silently or become expensive without visibility.

Typical gaps:
- No per-request latency or cost attribution
- No way to measure faithfulness / hallucination after a prompt or model change
- No prompt version comparison
- Traces scattered across application logs

**TraceForge** is an observability + evaluation platform that sits beside your existing LLM services (AgentForge, nest-rag-service, DocFlow, etc.) and answers:

> “What did every LLM call cost, how long did it take, and did quality regress?”

---

## 2. Goals & Non-Goals

### Goals
| Goal | Success metric |
|------|----------------|
| Ingest every LLM call with full context | < 10 ms overhead on client side |
| Latency & cost percentiles | p50 / p95 visible on dashboard |
| Offline evaluation | Faithfulness, relevance, hallucination scores |
| Prompt version comparison | Side-by-side metrics for `v1` vs `v2` |
| Easy integration | Single HTTP POST + API key |
| Portfolio-ready | Clean architecture, ADRs, runnable in < 15 min |

### Non-Goals (v1)
- Real-time streaming of tokens into the UI
- ClickHouse / high-cardinality analytics at 100k QPS
- Full multi-tenant SaaS billing
- Automatic online evaluation on every production request (can be added later)

---

## 3. High-Level Architecture

```
┌──────────────────────┐          X-API-Key           ┌─────────────────────────────┐
│  Your LLM Services   │  ─────────────────────────►  │     TraceForge API           │
│  • AgentForge        │     POST /api/v1/traces      │     (NestJS :4000)           │
│  • nest-rag-service  │                              │                             │
│  • DocFlow           │                              │  ┌─────────┐  ┌──────────┐  │
│  • Any client        │                              │  │ Traces  │  │Evaluations│ │
└──────────────────────┘                              │  │ Module  │  │  Module  │  │
                                                      │  └────┬────┘  └────┬─────┘  │
┌──────────────────────┐          JWT                 │       │            │        │
│  Next.js Dashboard   │  ─────────────────────────►  │  ┌────▼────────────▼─────┐  │
│  (:3000)             │   /metrics /traces /evals    │  │   Prisma + PostgreSQL │  │
└──────────────────────┘                              │  └───────────────────────┘  │
                                                      └─────────────────────────────┘
```

### Request flow (trace ingestion)

1. Client finishes an LLM call.
2. Client POSTs a structured trace to `/api/v1/traces` with `X-API-Key`.
3. API validates payload → checks idempotency via `traceId` → writes to Postgres.
4. Dashboard reads aggregated stats and individual traces via JWT-protected endpoints.

### Request flow (evaluation)

1. User creates a **Dataset** (golden questions + context + reference answers).
2. User creates an **Evaluation Run** (optionally supplying generated answers).
3. Service computes metrics (currently heuristic; ready for LLM-as-judge).
4. Aggregated scores + per-item results are stored and shown on the dashboard.

---

## 4. Component Breakdown

| Component | Responsibility | Tech |
|-----------|----------------|------|
| **Auth Module** | Register / login, JWT issuance, API key management | NestJS + Passport + bcrypt |
| **Traces Module** | Ingest, query, filter, aggregate stats | NestJS + Prisma |
| **Evaluations Module** | Datasets, runs, metric computation | NestJS |
| **Prompts Module** | Prompt version registry + comparison | NestJS |
| **Metrics Module** | Dashboard overview endpoint | NestJS (reuses TracesService) |
| **Health Module** | Liveness / DB check | NestJS |
| **Dashboard** | Login, overview cards, trace table, eval results | Next.js 14 + Tailwind |
| **Postgres** | Source of truth for all data | PostgreSQL 16 |
| **Redis** | Reserved for future queues / caching | Redis 7 |

---

## 5. Data Model (Core Entities)

```
User 1──* ApiKey
User (dashboard)

Trace
  - traceId (client idempotency key)
  - prompt, completion
  - model, provider, status
  - latencyMs, inputTokens, outputTokens, costUsd
  - toolCalls (JSON)
  - tags[], metadata, sessionId, promptVersion

PromptVersion
  - name + version (unique)
  - template, tags, isActive

EvaluationDataset 1──* EvaluationItem
EvaluationDataset 1──* EvaluationRun 1──* EvaluationResult
```

Full schema: `apps/api/prisma/schema.prisma`

---

## 6. Auth Design

| Actor | Mechanism | Header |
|-------|-----------|--------|
| Machine (AgentForge, RAG, etc.) | Long-lived API Key | `X-API-Key: tf_...` |
| Human (dashboard) | Short-lived JWT | `Authorization: Bearer <token>` |

- API keys are rotatable and revocable.
- JWT payload: `{ sub: userId, email }`.
- Default seeded key: `tf_demo_key_replace_in_production_abc123xyz`

---

## 7. Key Design Decisions

| Decision | Rationale |
|----------|-----------|
| Idempotent ingestion via `traceId` | Clients retry safely; no duplicate rows |
| Separate API-key vs JWT | High-volume machine traffic stays simple |
| Application-level percentiles (v1) | Clear code for portfolio; move to SQL/`percentile_cont` or ClickHouse later |
| Heuristic metrics first | Zero external LLM dependency for demos; structure ready for LLM-as-judge |
| Prompt version as first-class field | Enables A/B comparison — highest ROI activity in LLM systems |
| Single Postgres | Simplicity for portfolio; easy to split later |

---

## 8. Scalability Path (Future)

| Volume | Recommendation |
|--------|----------------|
| < 10k traces/day | Current design is fine |
| 10k–1M/day | Add indexes, move stats to materialized views or SQL percentiles |
| > 1M/day | Move traces to ClickHouse / Timescale; keep metadata in Postgres |
| Background evals | BullMQ + Redis workers |
| Multi-tenant | Add `tenantId` to every table + guard |

---

## 9. Security Considerations

- Passwords hashed with bcrypt (cost 12)
- JWT secret must be changed in production
- API keys stored in plain text (acceptable for portfolio; hash in production)
- CORS restricted to dashboard origin
- Throttling enabled (120 req/min)
- No PII required in traces (clients control what they send)

---

## 10. Observability of the Platform Itself

- Structured health endpoint: `GET /api/v1/health`
- Ready for OpenTelemetry (hooks already planned in architecture)
- All writes go through Prisma → easy to add audit logging

---

## 11. Integration Contract (Client Side)

Minimal successful trace:

```json
{
  "traceId": "uuid-v4",
  "prompt": "...",
  "completion": "...",
  "model": "gemini-2.0-flash",
  "provider": "gemini",
  "latencyMs": 812,
  "inputTokens": 420,
  "outputTokens": 180,
  "costUsd": 0.00009,
  "status": "success",
  "tags": ["rag", "production"],
  "promptVersion": "system-rag@v2"
}
```

See `docs/03-API-REFERENCE.md` for full contract and all endpoints.

# TraceForge — Architecture Diagrams & Deep Dive

---

## 1. System Context (C4 Level 1)

```
                  ┌─────────────────────────────────────┐
                  │           TraceForge                │
                  │  Observability + Evaluation Platform│
                  └───────────────┬─────────────────────┘
                                  │
        ┌─────────────────────────┼─────────────────────────┐
        │                         │                         │
        ▼                         ▼                         ▼
┌───────────────┐       ┌─────────────────┐       ┌─────────────────┐
│ AgentForge    │       │ nest-rag-service│       │ DocFlow /      │
│ (LangGraph)   │       │ (NestJS RAG)    │       │ other clients   │
└───────────────┘       └─────────────────┘       └─────────────────┘
        │                         │                         │
        └─────────────────────────┼─────────────────────────┘
                                  │  POST /traces (X-API-Key)
                                  ▼
                        ┌──────────────────┐
                        │  Dashboard Users │
                        │  (JWT)           │
                        └──────────────────┘
```

---

## 2. Container Diagram (C4 Level 2)

```
┌─ TraceForge Boundary ─────────────────────────────────────────────────┐
│                                                                       │
│  ┌─────────────────────┐         ┌─────────────────────┐              │
│  │  Next.js Dashboard  │◄─JWT───►│   NestJS API        │              │
│  │  :3000              │         │   :4000             │              │
│  │                     │         │                     │              │
│  │  • Overview cards   │         │  Auth / Traces /    │              │
│  │  • Trace explorer   │         │  Evaluations /      │              │
│  │  • Eval results     │         │  Prompts / Metrics  │              │
│  └─────────────────────┘         └──────────┬──────────┘              │
│                                             │                         │
│                                             ▼                         │
│                                  ┌─────────────────────┐              │
│                                  │  PostgreSQL :15432  │              │
│                                  │  (or 5432)          │              │
│                                  └─────────────────────┘              │
│                                             │                         │
│                                  ┌─────────────────────┐              │
│                                  │  Redis :6379        │              │
│                                  │  (future queues)    │              │
│                                  └─────────────────────┘              │
└───────────────────────────────────────────────────────────────────────┘
```

---

## 3. Component Diagram — API (C4 Level 3)

```
┌─ NestJS API ──────────────────────────────────────────────────────────┐
│                                                                       │
│  main.ts                                                              │
│    ├── Global prefix: /api/v1                                         │
│    ├── ValidationPipe                                                 │
│    ├── CORS                                                           │
│    └── Swagger at /api                                                │
│                                                                       │
│  ┌─ AuthModule ─────────────────────────────────────────────────────┐ │
│  │  AuthController   AuthService   JwtStrategy   ApiKeyGuard        │ │
│  │  • register / login / me                                         │ │
│  │  • create / list API keys                                        │ │
│  └──────────────────────────────────────────────────────────────────┘ │
│                                                                       │
│  ┌─ TracesModule ───────────────────────────────────────────────────┐ │
│  │  TracesController   TracesService                                │ │
│  │  • POST   /traces          (ApiKey)                              │ │
│  │  • GET    /traces          (JWT)                                 │ │
│  │  • GET    /traces/stats    (JWT)                                 │ │
│  │  • GET    /traces/:id      (JWT)                                 │ │
│  └──────────────────────────────────────────────────────────────────┘ │
│                                                                       │
│  ┌─ EvaluationsModule ──────────────────────────────────────────────┐ │
│  │  • Datasets CRUD                                                 │ │
│  │  • Add items                                                     │ │
│  │  • Create & execute runs                                         │ │
│  │  • Metric computation (heuristic → LLM-as-judge ready)           │ │
│  └──────────────────────────────────────────────────────────────────┘ │
│                                                                       │
│  ┌─ PromptsModule ──┐  ┌─ MetricsModule ──┐  ┌─ HealthModule ──────┐ │
│  │ Prompt versions  │  │ /metrics/overview│  │ /health             │ │
│  └──────────────────┘  └──────────────────┘  └─────────────────────┘ │
│                                                                       │
│  PrismaModule (global) → PrismaService → PostgreSQL                   │
└───────────────────────────────────────────────────────────────────────┘
```

---

## 4. Sequence Diagram — Trace Ingestion

```
Client                ApiKeyGuard           TracesController      TracesService       Prisma
  │                        │                       │                    │               │
  │  POST /traces          │                       │                    │               │
  │  X-API-Key: tf_xxx     │                       │                    │               │
  │───────────────────────►│                       │                    │               │
  │                        │ validateApiKey()      │                    │               │
  │                        │──────────────────────►│                    │               │
  │                        │◄──────────────────────│                    │               │
  │                        │                       │ create(dto)        │               │
  │                        │                       │───────────────────►│               │
  │                        │                       │                    │ findUnique    │
  │                        │                       │                    │ (traceId)     │
  │                        │                       │                    │──────────────►│
  │                        │                       │                    │◄──────────────│
  │                        │                       │                    │ create /      │
  │                        │                       │                    │ return existing│
  │                        │                       │                    │──────────────►│
  │                        │                       │◄───────────────────│               │
  │◄───────────────────────────────────────────────│                    │               │
  │  201 / existing trace  │                       │                    │               │
```

---

## 5. Sequence Diagram — Evaluation Run

```
Dashboard (JWT)          EvaluationsController       EvaluationsService          Prisma
  │                              │                           │                     │
  │ POST /evaluations/runs       │                           │                     │
  │ { datasetId, name, ... }     │                           │                     │
  │─────────────────────────────►│                           │                     │
  │                              │ createRun(dto)            │                     │
  │                              │──────────────────────────►│                     │
  │                              │                           │ load dataset+items  │
  │                              │                           │────────────────────►│
  │                              │                           │◄────────────────────│
  │                              │                           │ status = running    │
  │                              │                           │ for each item:      │
  │                              │                           │   computeMetrics()  │
  │                              │                           │   save Result       │
  │                              │                           │ aggregate scores    │
  │                              │                           │ status = completed  │
  │                              │◄──────────────────────────│                     │
  │◄─────────────────────────────│                           │                     │
  │  run + results               │                           │                     │
```

---

## 6. Data Flow — Metrics Aggregation

```
Traces table
    │
    │  SELECT latency, cost, status, model, provider
    ▼
TracesService.getStats()
    │
    ├── sort latencies → p50 / p95
    ├── successCount / total → successRate
    ├── sum(costUsd) → totalCostUsd
    ├── group by model → byModel { count, cost, avgLatency }
    └── group by provider → byProvider { count, cost }
    │
    ▼
GET /api/v1/metrics/overview  →  Dashboard cards
```

---

## 7. Deployment View

```
Developer machine / VPS
│
├── docker compose
│     ├── traceforge-postgres   (port 15432 → 5432)
│     └── traceforge-redis      (port 6379)
│
├── apps/api
│     └── nest start --watch    (:4000)
│
└── apps/web
      └── next dev              (:3000)
```

Production target (future):
- API + Web behind reverse proxy (Caddy / Nginx)
- Managed Postgres (RDS / Neon / Supabase)
- Optional: Redis Cloud, OpenTelemetry → Grafana Tempo

---

## 8. Technology Choices (Why)

| Choice | Why |
|--------|-----|
| NestJS | Matches your existing stack (AgentForge companion, nest-rag-service) |
| Prisma | Type-safe, fast migrations, excellent DX for portfolio |
| PostgreSQL | Reliable, JSON support for toolCalls/metadata, easy local Docker |
| Next.js App Router | Simple dashboard, same language as API |
| API Key + JWT dual auth | Correct separation of machine vs human traffic |
| Heuristic metrics first | Demo works offline; structure ready for real LLM judge |

---

## 9. Extension Points (Where to grow)

1. **LLM-as-judge** → replace `computeMetrics()` body
2. **Background jobs** → move `executeRun` to BullMQ worker
3. **OpenTelemetry** → add SDK in main.ts and instrument LLM client wrappers
4. **ClickHouse** → dual-write or migrate high-volume Trace table
5. **Multi-tenancy** → add `tenantId` + row-level guards
6. **Alerting** → webhook when p95 or daily cost exceeds threshold

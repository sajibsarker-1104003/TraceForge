# TraceForge — LLM Observability + Evaluation Platform

**Production-grade portfolio project** for tracing, measuring, and evaluating LLM / Agent / RAG systems.

Built for Backend & AI Platform engineers who care about **latency, cost, faithfulness, and reliability** — not just demos.

---

## Why this project exists

Most portfolios show “I built a chatbot” or “I built RAG”.  
Almost nobody shows they can **observe, measure, and improve** those systems in production.

TraceForge fills that gap:

- Ingest every LLM call (prompt, model, tokens, latency, cost, tool calls, metadata)
- Run offline evaluation suites (faithfulness, answer relevance, hallucination rate, tool success)
- Compare prompt versions and models side-by-side
- Dashboard + clean API for integration with your existing AgentForge / RAG services

---

## Features

### Core Observability
- **Trace Ingestion API** — single endpoint to log any LLM call
- Structured traces: prompt, completion, model, provider, tokens (in/out), latency, cost, status, tool calls, tags, metadata
- Filtering & search by model, provider, status, latency range, cost range, tags, date
- Trace detail view with full request/response and tool call timeline

### Evaluation Engine
- Create evaluation datasets (questions + ground-truth answers / contexts)
- Run evaluation jobs against any set of traces or new generations
- Built-in metrics (extensible):
  - Faithfulness (how grounded the answer is in context)
  - Answer Relevance
  - Hallucination rate (simple heuristic + structure for LLM-as-judge)
  - Tool success rate (for agent traces)
  - Latency & cost percentiles
- Side-by-side comparison of prompt versions / models

### Dashboard
- Overview cards: total traces, avg latency (p50/p95), total cost, error rate
- Trace explorer with filters
- Evaluation runs history + results
- Model / prompt comparison charts
- Cost breakdown by model & provider

### Engineering
- NestJS + Prisma + PostgreSQL
- OpenTelemetry-ready structure
- JWT auth + API key support for ingestion
- Docker Compose (one command to run everything)
- Clean architecture, ADRs, and production patterns

---

## Tech Stack

| Layer          | Technology                          |
|----------------|-------------------------------------|
| API            | NestJS 10, Prisma, PostgreSQL       |
| Auth           | JWT + API Keys                      |
| Frontend       | Next.js 14 (App Router), Tailwind   |
| Charts         | Recharts                            |
| Observability  | Structured logging + OTEL hooks     |
| Infra          | Docker Compose, Redis (optional)    |

---

## Quick Start

### Prerequisites
- Node.js 20+
- Docker & Docker Compose
- pnpm (recommended) or npm

### 1. Clone / Unzip
```bash
cd traceforge
```

### 2. Start infrastructure
```bash
docker compose up -d
```

This starts:
- PostgreSQL on `localhost:5432`
- Redis on `localhost:6379` (optional, for future queue)

### 3. Setup API
```bash
cd apps/api
cp .env.example .env
pnpm install   # or npm install
pnpm prisma generate
pnpm prisma migrate dev
pnpm seed      # creates demo user + sample traces + eval dataset
pnpm start:dev
```

API runs at: http://localhost:4000  
Swagger: http://localhost:4000/api

### 4. Setup Dashboard
```bash
cd apps/web
cp .env.example .env.local
pnpm install
pnpm dev
```

Dashboard: http://localhost:3000

### Default credentials
- Email: `admin@traceforge.dev`
- Password: `TraceForge2026!`

---

## Project Structure

```
traceforge/
├── apps/
│   ├── api/                     # NestJS backend
│   │   ├── src/
│   │   │   ├── modules/
│   │   │   │   ├── auth/
│   │   │   │   ├── traces/
│   │   │   │   ├── evaluations/
│   │   │   │   ├── prompts/
│   │   │   │   ├── metrics/
│   │   │   │   └── health/
│   │   │   ├── common/
│   │   │   ├── config/
│   │   │   └── prisma/
│   │   ├── prisma/
│   │   └── ...
│   └── web/                     # Next.js dashboard
├── docker/
├── docs/
│   ├── ARCHITECTURE.md
│   ├── ADR/
│   └── API.md
├── scripts/
├── docker-compose.yml
└── README.md
```

---

## How to integrate with your existing projects

### From AgentForge / any Python service
```python
import httpx, time, uuid

def log_trace(
    prompt: str,
    completion: str,
    model: str,
    provider: str = "gemini",
    latency_ms: int = 0,
    input_tokens: int = 0,
    output_tokens: int = 0,
    cost_usd: float = 0.0,
    tool_calls: list = None,
    tags: list = None,
    metadata: dict = None,
):
    httpx.post(
        "http://localhost:4000/api/v1/traces",
        headers={"X-API-Key": "your-api-key"},
        json={
            "traceId": str(uuid.uuid4()),
            "prompt": prompt,
            "completion": completion,
            "model": model,
            "provider": provider,
            "latencyMs": latency_ms,
            "inputTokens": input_tokens,
            "outputTokens": output_tokens,
            "costUsd": cost_usd,
            "toolCalls": tool_calls or [],
            "tags": tags or [],
            "metadata": metadata or {},
            "status": "success",
        },
        timeout=5.0,
    )
```

### From NestJS RAG Service
Use the provided NestJS interceptor or call the same endpoint after each LLM invocation.

---

## Next Steps / Roadmap (for you to extend)

1. **Add real LLM-as-judge** evaluation (call Groq / Gemini for faithfulness scoring)
2. **OpenTelemetry exporter** → send spans to Jaeger / Grafana Tempo
3. **ClickHouse** migration for high-volume traces
4. **Alerting** (webhook when p95 latency or cost spikes)
5. **Prompt registry** with versioning and A/B test support
6. **Per-tenant isolation** (multi-tenant SaaS mode)
7. Connect your real AgentForge + DocFlow + nest-rag-service traces

---

## License

MIT — use freely in your portfolio and interviews.

Built as a serious engineering artifact, not a toy demo.

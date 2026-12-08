# TraceForge — Features & Roadmap

## Implemented (current)

### Backend
- JWT auth + API key auth for ingestion
- API key create / list / **revoke**
- Trace ingestion (idempotent via `traceId`)
- Trace list with filters: model, provider, status, tag, latency range, date, **full-text search (`q`)**
- Metrics overview: totals, p50/p95, cost, byModel, byProvider, **latencyBuckets**
- Evaluation datasets + runs
- **LLM-as-Judge** (optional): set `GROQ_API_KEY` or `GEMINI_API_KEY` — falls back to heuristic
- Prompt version registry
- Health + Swagger

### Frontend
- Login
- Overview cards
- **Cost-by-model chart** (Recharts)
- **Latency distribution chart**
- Trace explorer with **filters + search**
- **Trace detail modal** (prompt, completion, tool calls, metadata)
- Evaluation runs + detail modal with scores
- **API Keys tab**: create, list, revoke, last-used

---

## Next (optional)

- Background evaluation jobs (BullMQ)
- OpenTelemetry export
- Alert webhooks
- Prompt A/B comparison UI
- CSV dataset import
- Multi-tenant

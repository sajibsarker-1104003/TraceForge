# TraceForge Architecture

## High-level

```
┌─────────────────┐     X-API-Key      ┌──────────────────────┐
│  AgentForge /   │ ─────────────────► │  TraceForge API      │
│  RAG Service /  │   POST /traces     │  (NestJS)            │
│  Any LLM client │                    │                      │
└─────────────────┘                    │  ┌────────────────┐  │
                                       │  │ Traces Module  │  │
┌─────────────────┐     JWT            │  │ Evaluations    │  │
│  Next.js        │ ─────────────────► │  │ Prompts        │  │
│  Dashboard      │   /metrics, etc.   │  │ Metrics        │  │
└─────────────────┘                    │  └────────────────┘  │
                                       │           │          │
                                       │           ▼          │
                                       │  ┌────────────────┐  │
                                       │  │  PostgreSQL    │  │
                                       │  └────────────────┘  │
                                       └──────────────────────┘
```

## Design decisions

### 1. Idempotent trace ingestion
Clients send a client-generated `traceId`. Duplicate POSTs return the existing record instead of creating duplicates. Critical for retries.

### 2. API Key for ingestion, JWT for dashboard
- High-volume ingestion uses long-lived API keys (`X-API-Key`).
- Human users use short-lived JWTs.
- Keeps machine-to-machine auth simple and rotatable.

### 3. Evaluation metrics are pluggable
The current metrics are simple token-overlap heuristics so the project runs with zero external LLM calls.
The data model and service structure are ready for:
- LLM-as-judge (call Groq/Gemini for faithfulness scores)
- RAGAS / DeepEval integration
- Custom business metrics

### 4. Prompt versioning as first-class citizen
`promptVersion` on traces + dedicated `PromptVersion` table enables A/B comparison of system prompts — one of the highest-ROI activities in production LLM systems.

### 5. Stats computed in application layer (for portfolio scale)
For high volume you would move percentile calculation to SQL (`percentile_cont`) or ClickHouse. Current implementation is clear and sufficient for demo + early production.

## Extending

1. **Background evaluation jobs** — move `executeRun` to a queue (BullMQ + Redis).
2. **OpenTelemetry** — add OTEL SDK and export spans alongside the structured Trace records.
3. **Multi-tenancy** — add `tenantId` to every table and enforce in guards.
4. **Real LLM judge** — inject an `LlmJudgeService` that calls your preferred provider.

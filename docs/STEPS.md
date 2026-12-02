# What to do next — TraceForge Portfolio Project

## Phase 0 — Get it running (30–45 min)

1. Unzip the project
2. `docker compose up -d`
3. In `apps/api`:
   - `cp .env.example .env`
   - `pnpm install` (or npm)
   - `pnpm prisma generate`
   - `pnpm prisma migrate dev --name init`
   - `pnpm seed`
   - `pnpm start:dev`
4. In `apps/web`:
   - `cp .env.example .env.local`
   - `pnpm install`
   - `pnpm dev`
5. Open http://localhost:3000 and login with the seeded credentials
6. Explore Swagger at http://localhost:4000/api

## Phase 1 — Make it yours (high impact)

1. **Connect your real systems**
   - Add the Python/NestJS client snippet from README into AgentForge and nest-rag-service
   - Start sending real traces from your existing projects
   - Update tags (`agentforge`, `docflow`, `rag-service`, etc.)

2. **Replace heuristic metrics with LLM-as-judge**
   - In `evaluations.service.ts` → `computeMetrics`
   - Call Groq / Gemini with a judge prompt that returns JSON scores
   - This single change makes the evaluation story much stronger in interviews

3. **Add a real evaluation loop**
   - When you change a prompt or retrieval strategy in nest-rag-service, automatically create an EvaluationRun against the golden dataset
   - Show before/after metrics in the dashboard

## Phase 2 — Production polish (for senior signal)

1. Add OpenTelemetry instrumentation around LLM calls
2. Move evaluation execution to a background job (BullMQ)
3. Add alerting rules (webhook when p95 > X or cost > Y)
4. Multi-tenant isolation if you want to position this as a SaaS product
5. Write 2–3 Architecture Decision Records in `docs/ADR/`

## Phase 3 — Portfolio presentation

1. Add this project as a full case study in your existing portfolio (`data/resume.ts`)
2. Record a 2–3 minute Loom:
   - Problem (most AI projects are not measured)
   - Architecture walkthrough
   - Live demo of traces + evaluation run
   - How it integrates with AgentForge / RAG
3. Put clear metrics on the project card:
   - “Ingests traces with full cost & latency attribution”
   - “Offline evaluation suite with faithfulness / relevance / hallucination”
   - “Prompt version comparison”

## Interview talking points

- “I treat LLM systems like any other production service — I need latency percentiles, error rates, and cost per request.”
- “Most teams only look at accuracy of demos. I built evaluation so I can measure regression when I change prompts or models.”
- “Idempotent ingestion and API-key auth were deliberate so this can sit in front of multiple services without breaking retries.”

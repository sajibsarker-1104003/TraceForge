# TraceForge Documentation Index

Complete A–Z documentation for the LLM Observability + Evaluation Platform.

| Doc | Contents |
|-----|----------|
| [01-SYSTEM-DESIGN.md](./01-SYSTEM-DESIGN.md) | Problem, goals, high-level design, data model, auth, decisions, scalability |
| [02-ARCHITECTURE.md](./02-ARCHITECTURE.md) | C4 diagrams, sequence diagrams, component breakdown, deployment view |
| [03-API-REFERENCE.md](./03-API-REFERENCE.md) | Every endpoint with curl examples + e2e test script |
| [04-TESTING-CHECKLIST.md](./04-TESTING-CHECKLIST.md) | Step-by-step verification of all features |
| [ARCHITECTURE.md](./ARCHITECTURE.md) | Original short architecture notes |
| [STEPS.md](./STEPS.md) | Roadmap — what to build next for portfolio impact |

---

## Quick Start Recap

```bash
# Infrastructure (use free port, e.g. 15432)
docker compose up -d

# API
cd apps/api
cp .env.example .env   # ensure DATABASE_URL port matches docker-compose
npm install
npx prisma generate
npx prisma migrate dev --name init
npm run seed
npm run start:dev

# Dashboard (new terminal)
cd apps/web
cp .env.example .env.local
npm install
npm run dev
```

- API: http://localhost:4000  
- Swagger: http://localhost:4000/api  
- Dashboard: http://localhost:3000  
- Login: `admin@traceforge.dev` / `TraceForge2026!`  
- Demo API Key: `tf_demo_key_replace_in_production_abc123xyz`

---

## Recommended Reading Order

1. **System Design** → understand *why* the system exists  
2. **Architecture** → understand *how* the pieces fit  
3. **API Reference** → exercise every endpoint  
4. **Testing Checklist** → prove it works end-to-end  
5. **STEPS** → decide what to improve next for interviews

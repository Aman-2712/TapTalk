# TapTalk — Project Overview

## Product
Affordable, offline-first assistive communication (AAC) SaaS platform for people with speech and communication disabilities. Adds Indian Sign Language (ISL) recognition and multilingual translation as a backend AI layer.

## Repository Layout
```
TapTalk/
├── frontend/          # Next.js 14 (App Router) + TypeScript + Tailwind + Zustand + Dexie
├── backend/           # Python FastAPI hybrid AI backend
│   ├── app/
│   │   ├── api/           # Versioned REST + WebSocket routes
│   │   ├── core/          # Config, logging, database, security
│   │   ├── expert_system_01/   # Sign Language Identification
│   │   ├── expert_system_02/   # Local Language Translation
│   │   ├── agent/         # TapTalk AI Agent (orchestration)
│   │   ├── safety/        # Independent Safety & Recovery Engine
│   │   ├── knowledge/     # Vocabulary, dictionaries, regional resources
│   │   ├── models/        # SQLAlchemy ORM models
│   │   ├── schemas/       # Pydantic request/response schemas
│   │   └── infrastructure/ # Session mgmt, audit, metrics
│   ├── alembic/           # DB migrations
│   ├── tests/             # Unit + integration + e2e tests
│   └── docs/              # Architecture diagrams, API docs
├── docker-compose.yml
├── .env.example
└── README.md
```

## Guiding Principles
1. The AI agent coordinates. Expert systems reason within their domains. The safety engine controls what reaches the user.
2. Never return fabricated recognition predictions or invented translations.
3. Free-only AI provider policy — never silently route to paid models.
4. Offline-first: Ollama local inference as final AI fallback.
5. Privacy: no raw video retention by default; camera data never sent to third-party APIs.
6. Modularity: model adapters allow swapping models without rewriting pipelines.

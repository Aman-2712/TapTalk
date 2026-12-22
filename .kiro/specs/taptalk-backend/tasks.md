# TapTalk Hybrid AI Backend — Implementation Tasks

## Phase 1: Foundation
- [x] Repository audit
- [x] Steering documentation
- [x] Spec (requirements, design, tasks)
- [ ] Directory scaffolding
- [ ] Backend requirements.txt
- [ ] .env.example
- [ ] docker-compose.yml
- [ ] Core config (Pydantic Settings)
- [ ] Database engine (async SQLAlchemy)
- [ ] Redis client
- [ ] Logging config
- [ ] Security (API key middleware)

## Phase 2: Database
- [ ] SQLAlchemy ORM models (all 15 entities)
- [ ] Pydantic schemas
- [ ] Alembic env.py + initial migration

## Phase 3: Expert System 01
- [ ] Frame ingestion
- [ ] Quality validator
- [ ] Preprocessor
- [ ] Landmark extractor (MediaPipe)
- [ ] Feature processor (spatial)
- [ ] Temporal processor
- [ ] Static classifier + adapter
- [ ] Dynamic recognizer + adapter
- [ ] Sequence recognizer
- [ ] Vocabulary matcher
- [ ] Linguistic validator
- [ ] Confidence assessor
- [ ] Result generator
- [ ] Model registry

## Phase 4: Expert System 02
- [ ] Sequence ingestion
- [ ] ILR builder
- [ ] Semantic interpreter
- [ ] Context manager
- [ ] Sentence reconstructor
- [ ] Language selector
- [ ] Locality resolver
- [ ] Translation adapter
- [ ] Vocabulary dictionary
- [ ] Grammar validator
- [ ] Translation validator
- [ ] Output generator

## Phase 5: AI Providers
- [ ] Base provider interface
- [ ] Gemini provider
- [ ] Groq provider
- [ ] OpenRouter provider
- [ ] Ollama provider
- [ ] Provider registry
- [ ] Circuit breaker
- [ ] Rate limit handler

## Phase 6: Agent
- [ ] Tool registry
- [ ] State machine
- [ ] Session context
- [ ] ES-01 dispatcher
- [ ] ES-02 dispatcher
- [ ] Planner
- [ ] Retry policy
- [ ] Timeout handler
- [ ] Agent controller
- [ ] Audit integration

## Phase 7: Safety Engine
- [ ] Confidence validator
- [ ] Translation integrity validator
- [ ] Sequence consistency validator
- [ ] Language correctness validator
- [ ] Vocabulary validator
- [ ] Output policy engine
- [ ] Result verifier
- [ ] Fallback engine (5 levels)
- [ ] Recovery coordinator
- [ ] Confirmation mechanism
- [ ] Incident logger
- [ ] Safety engine entry point

## Phase 8: Knowledge & Infrastructure
- [ ] ISL vocabulary
- [ ] Regional resources
- [ ] Translation dictionaries
- [ ] Phrase mappings
- [ ] Session manager
- [ ] Audit trail
- [ ] Metrics
- [ ] Feedback store

## Phase 9: API Layer
- [ ] Health endpoints
- [ ] Sessions endpoint
- [ ] Recognition endpoints
- [ ] Translation endpoints
- [ ] Preferences endpoints
- [ ] Verification endpoints
- [ ] Feedback endpoint
- [ ] WebSocket recognition stream
- [ ] v1 router
- [ ] FastAPI app factory

## Phase 10: Frontend
- [ ] Next.js scaffold (package.json, tsconfig, tailwind, next.config)
- [ ] Types
- [ ] Dexie DB
- [ ] Zustand stores
- [ ] Typed API client
- [ ] AAC grid component
- [ ] Sentence builder component
- [ ] Camera/sign component
- [ ] Translation display component
- [ ] App pages (home, caregiver, settings)
- [ ] Layout + PWA manifest

## Phase 11: Tests
- [ ] conftest.py + fixtures
- [ ] ES-01 pipeline tests
- [ ] ES-02 pipeline tests
- [ ] Agent tests
- [ ] Safety engine tests
- [ ] Provider tests
- [ ] API tests
- [ ] Database tests

## Phase 12: Docs & Deployment
- [ ] architecture.md
- [ ] api_reference.md
- [ ] ollama_setup.md
- [ ] provider_setup.md
- [ ] model_dataset_setup.md
- [ ] Dockerfile
- [ ] Updated README

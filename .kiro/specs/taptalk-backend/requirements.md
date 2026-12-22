# TapTalk Hybrid AI Backend — Requirements

## Functional Requirements

### FR-01: Sign Language Identification (ES-01)
- FR-01.1: Accept video frames via WebSocket or multipart upload
- FR-01.2: Validate frame quality (blur score, lighting, hand presence)
- FR-01.3: Extract MediaPipe hand landmarks (21 points × 2 hands) and body pose (33 points)
- FR-01.4: Classify static signs using spatial landmark features
- FR-01.5: Recognize dynamic gestures using temporal sequences
- FR-01.6: Return MODEL_NOT_CONFIGURED when no trained weights are loaded
- FR-01.7: Return confidence scores with every recognition result
- FR-01.8: Never return fabricated recognition predictions
- FR-01.9: Support ISL as primary target; architecture extensible to other sign languages
- FR-01.10: Maintain a model registry with version tracking

### FR-02: Local Language Translation (ES-02)
- FR-02.1: Accept structured sign sequences (not raw video) as input
- FR-02.2: Build an intermediate linguistic representation before generating output text
- FR-02.3: Reconstruct grammatically correct sentences — not word-for-word substitution
- FR-02.4: Support en-IN, te-IN, hi-IN as initial target languages
- FR-02.5: User-selected language takes precedence over detected locale
- FR-02.6: Regional vocabulary hints require explicit user consent
- FR-02.7: Produce TTS-ready text output alongside translation

### FR-03: AI Agent Orchestration
- FR-03.1: Manage the full sign-to-speech pipeline via a state machine
- FR-03.2: Invoke ES-01 first; invoke ES-02 only when recognition confidence is sufficient
- FR-03.3: Use LLM only for semantic reasoning — not as recognition or final translation authority
- FR-03.4: Enforce structured tool interfaces; LLM cannot call arbitrary backend functions
- FR-03.5: Apply bounded retry policy (configurable max attempts)
- FR-03.6: Apply per-step timeouts
- FR-03.7: Integrate with the audit trail at every state transition
- FR-03.8: Request user confirmation when results are ambiguous

### FR-04: Independent Safety & Recovery Engine
- FR-04.1: Operate independently of the AI agent and all LLM providers
- FR-04.2: Validate recognition confidence, translation integrity, sequence consistency, language correctness
- FR-04.3: Implement 5-level recovery hierarchy (Retry → Secondary cloud → Ollama → Deterministic → Safe degradation)
- FR-04.4: Be capable of rejecting any AI-produced output
- FR-04.5: LLM must not modify confidence thresholds or bypass verification
- FR-04.6: Expose uncertainty to the user rather than producing a low-confidence output silently

### FR-05: AI Provider Management
- FR-05.1: Support Gemini, Groq, OpenRouter, Ollama behind a common interface
- FR-05.2: Enforce AI_COST_POLICY=free_only — never route to paid models
- FR-05.3: Implement circuit breaker with exponential backoff per provider
- FR-05.4: Handle HTTP 429 and provider outages gracefully
- FR-05.5: Track token usage; prevent unbounded quota exhaustion
- FR-05.6: Never expose API keys to the frontend

### FR-06: Ollama Local Inference
- FR-06.1: Discover and health-check local Ollama models on startup
- FR-06.2: Activate when cloud providers are unavailable or quota-exhausted
- FR-06.3: Support structured JSON output and tool calling where available
- FR-06.4: Translations via Ollama pass the same safety verification as cloud translations

### FR-07: Database & Knowledge
- FR-07.1: PostgreSQL with SQLAlchemy 2.0 async models
- FR-07.2: Alembic migrations for all schema changes
- FR-07.3: Store recognition candidates, raw model results, verified results, and final translations separately
- FR-07.4: No raw video stored by default
- FR-07.5: Full audit log of all agent executions and verification decisions

### FR-08: API
- FR-08.1: Versioned REST under /api/v1/
- FR-08.2: WebSocket endpoint for real-time recognition streaming
- FR-08.3: Pydantic schemas for all request/response shapes
- FR-08.4: Consistent error envelope: {error_code, message, detail, request_id}

### FR-09: Frontend Integration
- FR-09.1: Scaffold Next.js 14 frontend (App Router + TypeScript + Tailwind + Zustand + Dexie)
- FR-09.2: Typed backend API client
- FR-09.3: Camera input → recognition status → translation display → TTS output flow
- FR-09.4: Preserve AAC symbol grid, sentence builder, caregiver tools, offline mode
- FR-09.5: Display confidence notices, fallback notifications, manual confirmation prompts

## Non-Functional Requirements
- NFR-01: All Python modules independently testable
- NFR-02: No unnecessary __init__.py files (use explicit imports)
- NFR-03: Pinned dependency versions in requirements.txt and package.json
- NFR-04: Docker Compose for local dev (PostgreSQL, Redis, Ollama service)
- NFR-05: .env.example with all required variables documented
- NFR-06: No sensitive data in logs

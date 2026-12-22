# TapTalk Backend Architecture

## Stack
- Python 3.11+
- FastAPI 0.111+
- Pydantic v2
- SQLAlchemy 2.0 (async)
- Alembic
- PostgreSQL 15
- Redis 7 (session cache, rate-limit counters)
- OpenCV 4.9
- MediaPipe 0.10
- PyTorch 2.3
- Ollama (local inference)

## Module Responsibilities

### Expert System 01 — Sign Language Identification
- Video/frame ingestion via WebSocket or multipart upload
- Input quality validation (blur, lighting, hand presence)
- MediaPipe hand landmark + body pose extraction
- Spatial feature processing (joint angles, relative positions)
- Temporal feature processing (optical flow, sequence windowing)
- Static sign classifier (MLP/CNN over landmark features)
- Dynamic gesture recognizer (LSTM/Transformer over frame sequences)
- Continuous sequence recognizer
- Sign vocabulary matching with ISL dictionary
- Linguistic sequence validation
- Confidence scoring
- MODEL_NOT_CONFIGURED state when no trained weights are present

### Expert System 02 — Local Language Translation
- Sign sequence ingestion (from ES-01 output)
- Intermediate linguistic representation (ILR) — not word-for-word substitution
- Semantic interpretation via LLM orchestrator
- Context-aware sentence reconstruction
- Target language: en-IN, te-IN, hi-IN (configurable)
- Regional vocabulary resolution (opt-in, user consent required)
- Grammar and translation validation
- Text + TTS-preparation output

### TapTalk AI Agent
- Central orchestrator using a state machine
- Tools: dispatch_es01, dispatch_es02, verify_result, request_confirmation
- LLM used only for semantic reasoning, not as recognition model
- Structured tool interfaces — LLM cannot call arbitrary backend functions
- Retry policy with bounded attempts
- Timeout handling
- Audit integration at every state transition

### Independent Safety & Recovery Engine
- Operates independently of the AI agent
- Validates recognition confidence, translation integrity, sequence consistency
- Recovery hierarchy: Retry → Secondary cloud → Ollama → Deterministic fallback → Safe degradation
- Can reject any AI-produced output
- LLM cannot modify confidence thresholds or bypass verification

## AI Provider Architecture
Providers (in priority order):
1. Google Gemini (free Developer API)
2. Groq (free developer tier)
3. OpenRouter (free-model endpoints)
4. Ollama (local)

All behind a common `BaseProvider` interface.
AI_COST_POLICY=free_only enforces no paid routing.
Circuit breaker per provider with exponential backoff.

## Database Entities
Users, UserPreferences, LocalityProfiles, TranslationSessions, RecognitionRecords,
SignSequences, SignVocabulary, TranslationRecords, RegionalLanguageResources,
ModelRegistry, AgentExecutions, VerificationRecords, FallbackRecords,
FeedbackRecords, AuditLogs

## API Surface
All routes under /api/v1/
Versioned REST endpoints + WebSocket for real-time recognition streaming.
Pydantic schemas for all request/response shapes.
Consistent error envelope: {error_code, message, detail, request_id}

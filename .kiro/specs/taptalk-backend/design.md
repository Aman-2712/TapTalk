# TapTalk Hybrid AI Backend — Design

## Directory Structure

```
backend/
├── app/
│   ├── main.py                    # FastAPI application factory
│   ├── api/
│   │   ├── v1/
│   │   │   ├── router.py          # Mounts all v1 sub-routers
│   │   │   ├── sessions.py
│   │   │   ├── recognition.py
│   │   │   ├── translation.py
│   │   │   ├── preferences.py
│   │   │   ├── verification.py
│   │   │   ├── feedback.py
│   │   │   └── health.py
│   │   └── ws/
│   │       └── recognition_stream.py   # WebSocket real-time recognition
│   ├── core/
│   │   ├── config.py              # Pydantic Settings
│   │   ├── database.py            # Async SQLAlchemy engine + session factory
│   │   ├── redis_client.py
│   │   ├── logging_config.py
│   │   └── security.py            # JWT / API key validation
│   ├── expert_system_01/
│   │   ├── pipeline.py            # Top-level ES-01 entry point
│   │   ├── ingestion.py           # Frame/video ingestion
│   │   ├── quality_validator.py   # Blur, lighting, hand-presence checks
│   │   ├── preprocessor.py        # Resize, normalise, convert
│   │   ├── landmark_extractor.py  # MediaPipe hands + pose
│   │   ├── feature_processor.py   # Spatial features (angles, distances)
│   │   ├── temporal_processor.py  # Sequence windowing, optical flow
│   │   ├── static_classifier.py   # MLP/CNN adapter
│   │   ├── dynamic_recognizer.py  # LSTM/Transformer adapter
│   │   ├── sequence_recognizer.py # Continuous sequence recognition
│   │   ├── vocabulary_matcher.py  # ISL dictionary lookup
│   │   ├── linguistic_validator.py
│   │   ├── confidence_assessor.py
│   │   ├── result_generator.py
│   │   └── model_registry.py      # Load / health-check / version management
│   ├── expert_system_02/
│   │   ├── pipeline.py            # Top-level ES-02 entry point
│   │   ├── sequence_ingestion.py
│   │   ├── ilr_builder.py         # Intermediate Linguistic Representation
│   │   ├── semantic_interpreter.py
│   │   ├── context_manager.py
│   │   ├── sentence_reconstructor.py
│   │   ├── language_selector.py
│   │   ├── locality_resolver.py
│   │   ├── translation_adapter.py
│   │   ├── vocabulary_dictionary.py
│   │   ├── grammar_validator.py
│   │   ├── translation_validator.py
│   │   └── output_generator.py
│   ├── agent/
│   │   ├── controller.py          # Agent entry point
│   │   ├── planner.py             # Execution plan builder
│   │   ├── state_machine.py       # FSM: IDLE → RECOGNIZING → TRANSLATING → VERIFYING → DONE
│   │   ├── session_context.py     # Per-session state
│   │   ├── tool_registry.py       # Registered tools the LLM may call
│   │   ├── es01_dispatcher.py
│   │   ├── es02_dispatcher.py
│   │   ├── retry_policy.py
│   │   ├── timeout_handler.py
│   │   └── audit_integration.py
│   ├── providers/
│   │   ├── base_provider.py       # Abstract interface
│   │   ├── gemini_provider.py
│   │   ├── groq_provider.py
│   │   ├── openrouter_provider.py
│   │   ├── ollama_provider.py
│   │   ├── provider_registry.py   # Selection + health checks
│   │   ├── circuit_breaker.py
│   │   └── rate_limit_handler.py
│   ├── safety/
│   │   ├── engine.py              # Independent Safety & Recovery Engine entry
│   │   ├── confidence_validator.py
│   │   ├── translation_integrity.py
│   │   ├── sequence_consistency.py
│   │   ├── language_correctness.py
│   │   ├── vocabulary_validator.py
│   │   ├── output_policy.py
│   │   ├── result_verifier.py
│   │   ├── fallback_engine.py
│   │   ├── recovery_coordinator.py
│   │   ├── confirmation_mechanism.py
│   │   └── incident_logger.py
│   ├── knowledge/
│   │   ├── isl_vocabulary.py
│   │   ├── regional_resources.py
│   │   ├── translation_dictionaries.py
│   │   └── phrase_mappings.py
│   ├── models/                    # SQLAlchemy ORM
│   │   └── orm.py
│   ├── schemas/                   # Pydantic schemas
│   │   └── schemas.py
│   └── infrastructure/
│       ├── session_manager.py
│       ├── audit_trail.py
│       ├── metrics.py
│       └── feedback_store.py
├── alembic/
│   ├── env.py
│   ├── script.py.mako
│   └── versions/
│       └── 0001_initial.py
├── tests/
│   ├── conftest.py
│   ├── test_es01_pipeline.py
│   ├── test_es02_pipeline.py
│   ├── test_agent.py
│   ├── test_safety_engine.py
│   ├── test_providers.py
│   ├── test_api.py
│   └── test_database.py
├── docs/
│   ├── architecture.md
│   ├── api_reference.md
│   ├── ollama_setup.md
│   ├── provider_setup.md
│   └── model_dataset_setup.md
├── requirements.txt
├── requirements-dev.txt
├── Dockerfile
├── .env.example
└── alembic.ini

frontend/
├── src/
│   ├── app/                       # Next.js App Router pages
│   ├── components/
│   │   ├── aac/                   # AAC grid, sentence builder
│   │   ├── sign/                  # Camera + recognition UI
│   │   ├── translation/           # Translation display
│   │   └── shared/
│   ├── lib/
│   │   ├── api-client.ts          # Typed backend client
│   │   ├── store.ts               # Zustand stores
│   │   └── db.ts                  # Dexie IndexedDB
│   ├── types/
│   │   └── index.ts
│   └── styles/
├── public/
├── next.config.ts
├── tailwind.config.ts
├── tsconfig.json
└── package.json
```

## Key Design Decisions

### Agent State Machine States
IDLE → PLAN_CREATED → ES01_DISPATCHED → ES01_COMPLETE → ES02_DISPATCHED →
ES02_COMPLETE → SAFETY_CHECK → AWAITING_CONFIRMATION → RESULT_APPROVED → DONE
                                                                        ↓ (on failure)
                                                               RECOVERY_ACTIVE → FALLBACK → DEGRADED

### Recognition Result Shape
```json
{
  "recognition_id": "uuid",
  "status": "SUCCESS | MODEL_NOT_CONFIGURED | LOW_CONFIDENCE | QUALITY_FAILED | ERROR",
  "candidates": [{"sign_id": "...", "label": "...", "confidence": 0.0}],
  "best_match": null,
  "confidence": 0.0,
  "sequence": [],
  "metadata": {}
}
```

### Translation Result Shape
```json
{
  "translation_id": "uuid",
  "status": "SUCCESS | INSUFFICIENT_INPUT | VALIDATION_FAILED | PROVIDER_UNAVAILABLE",
  "ilr": {},
  "text": "",
  "language": "en-IN",
  "tts_ready": "",
  "confidence": 0.0,
  "provider_used": "gemini | groq | openrouter | ollama | deterministic",
  "verified": false
}
```

# TapTalk Backend Audit

## Baseline

- Branch before work: `main`
- Latest baseline commit: `c223d0e`
- Remote: `origin/main`
- Existing local work: staged, with no local commit ahead of origin
- Dedicated branch: `feat/adaptive-backend-audit`

## Implementation status

| Area | Status | Evidence/limitation |
|---|---|---|
| Video/frame ingestion | COMPLETE | Base64 JPEG decoding and frame limits are implemented and tested |
| MediaPipe landmarks | PARTIAL | Hands, pose and face extraction exist; MediaPipe is optional and unavailable in the test environment |
| Recognition model loading | PLACEHOLDER/BLOCKED | Loads Torch checkpoints, but no trained weights/dataset are included |
| Static/dynamic recognition | PLACEHOLDER | Architecture adapters exist; output requires a real compatible checkpoint |
| Translation orchestration | COMPLETE | ILR, provider adapter, deterministic fallback and grammar checks execute locally |
| Language registry | NEEDS REFACTOR → COMPLETE | Config-backed language registry added; database migration also available |
| Sign-language registry | NEEDS REFACTOR → COMPLETE | Config-backed sign-language registry added; recognition validates configured languages |
| AI providers | PARTIAL | Gemini, Groq, OpenRouter and Ollama adapters exist; live credentials and paid/free classification must be verified externally |
| Provider fallback | COMPLETE | Registry has ordered free-only failover and Ollama/local fallback |
| Independent safety | COMPLETE | Independent structural, confidence, sequence and language checks remain enforceable |
| Deterministic fallback | COMPLETE | Resource-backed approved mappings and safe degradation |
| PostgreSQL/Alembic | PARTIAL | Initial migration and adaptive migration exist; PostgreSQL service was not available for migration execution |
| SQLAlchemy ORM | PARTIAL | Core preference/session/feedback/audit entities added; full data-layer integration remains incremental |
| Frontend API compatibility | NEEDS REFACTOR | Backend API paths remain compatible; frontend build could not run due to missing dependency/path setup |

## Hardcoded components audit

- Language names and provider model defaults: **CONFIGURABLE SETTING** in environment/config registries
- Recognition class labels: **PLACEHOLDER LIMITATION** / model checkpoint capability
- Model architectures and supported frame counts: **HARDCODED MODEL CAPABILITY** with registry metadata needed for full production
- Database ports and localhost defaults: **DEPLOYMENT ASSUMPTION**
- Confidence thresholds: **CONFIGURABLE SETTING** / registry profile
- Retry, timeout and circuit-breaker values: **CONFIGURABLE SETTING**
- State-machine transitions: **ACCEPTABLE CONSTANT** / controlled security logic
- Approved translation fallback mappings: refactored to **DATABASE-READY CONFIGURATION**
- Regional vocabulary seeds: refactored to **DATABASE-READY CONFIGURATION**
- Provider names and adapters: **PLUGIN CAPABILITY** / future providers require an adapter registration

## Verification

- Backend tests: `53 passed`
- Frontend build: blocked locally: `next` unavailable and npm reported an invalid `\\?` path when dependencies were restored
- Live provider accuracy/connectivity: not claimed
- Trained recognition accuracy: not claimed

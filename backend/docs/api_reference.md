# TapTalk Backend API Reference

Base URL: `http://localhost:8000/api/v1`

All requests accept and return JSON. Errors use the envelope:
```json
{"error_code": "...", "message": "...", "detail": null, "request_id": null}
```

---

## Health

### GET /health
Returns overall API health.

### GET /health/providers
Returns health status of each AI provider (gemini, groq, openrouter, ollama).

### GET /health/models
Returns health of ISL recognition models. `NOT_CONFIGURED` means no model weights are loaded.

### GET /health/metrics
Returns runtime metrics: recognition accuracy, translation attempts, fallback activations.

---

## Sessions

### POST /sessions
Create a translation session.

**Body:**
```json
{"user_id": "optional", "target_language": "en-IN"}
```
**Response:** `{"id": "uuid", "status": "active", "started_at": "..."}`

---

## Recognition

### POST /recognition
Submit base64-encoded JPEG frames for ISL recognition.

**Body:**
```json
{
  "session_id": "uuid",
  "frames_b64": ["<base64>", ...],
  "target_sign_language": "ISL"
}
```

**Response:** `RecognitionResult`
- `status`: `SUCCESS | MODEL_NOT_CONFIGURED | LOW_CONFIDENCE | QUALITY_FAILED | ERROR`
- `candidates`: top sign matches with confidence scores
- `sign_sequence`: recognised ISL sign IDs

**Critical:** `MODEL_NOT_CONFIGURED` is an expected state — no trained weights are loaded. It is never a fake prediction.

### GET /recognition/{id}
Retrieve a previous recognition result.

---

## Translation

### POST /translation
Translate a recognised sign sequence to a target language.

**Body:**
```json
{
  "session_id": "uuid",
  "recognition_id": "uuid",
  "target_language": "en-IN",
  "locality_state": "Telangana",
  "locality_consent": false
}
```

**Response:** `TranslationResult`
- `is_verified`: `true` only after safety engine approval
- `provider_used`: which AI provider generated the translation

### GET /translation/{id}
Retrieve a translation result.

---

## Verification

### GET /verification/{id}
Retrieve a safety verification result.
- `verdict`: `APPROVED | REJECTED | NEEDS_CONFIRMATION`
- `checks_passed`, `checks_failed`: which safety checks ran

---

## Preferences

### GET /preferences
Return user preferences (or defaults for anonymous users).

### PUT /preferences/locality
Update locality profile. `consent_given` must be `true`.

---

## Feedback

### POST /feedback
Submit translation feedback.

```json
{"session_id": "...", "translation_record_id": "...", "rating": 4, "comment": "..."}
```

---

## WebSocket

### ws://host/ws/recognition
Real-time recognition streaming.

**Client → Server:** `WSFrameMessage`
```json
{"type": "frame", "session_id": "...", "frame_b64": "<base64>", "frame_index": 0}
```

**Server → Client:** `WSRecognitionUpdate`
```json
{
  "type": "recognition_update",
  "recognition_id": "...",
  "status": "SUCCESS",
  "partial_candidates": [...],
  "confidence": 0.87,
  "is_final": true
}
```

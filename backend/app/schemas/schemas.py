"""
Pydantic v2 schemas for all API request/response shapes.
All inter-service communication uses these schemas — never raw dicts.
"""
from __future__ import annotations

from datetime import datetime
from enum import Enum
from typing import Any, Literal

from pydantic import BaseModel, Field, field_validator


# ── Enums ─────────────────────────────────────────────────────────────────────

class RecognitionStatus(str, Enum):
    SUCCESS = "SUCCESS"
    MODEL_NOT_CONFIGURED = "MODEL_NOT_CONFIGURED"
    LOW_CONFIDENCE = "LOW_CONFIDENCE"
    QUALITY_FAILED = "QUALITY_FAILED"
    INSUFFICIENT_FRAMES = "INSUFFICIENT_FRAMES"
    ERROR = "ERROR"


class TranslationStatus(str, Enum):
    SUCCESS = "SUCCESS"
    INSUFFICIENT_INPUT = "INSUFFICIENT_INPUT"
    VALIDATION_FAILED = "VALIDATION_FAILED"
    PROVIDER_UNAVAILABLE = "PROVIDER_UNAVAILABLE"
    SAFETY_REJECTED = "SAFETY_REJECTED"
    ERROR = "ERROR"


class VerificationVerdict(str, Enum):
    APPROVED = "APPROVED"
    REJECTED = "REJECTED"
    NEEDS_CONFIRMATION = "NEEDS_CONFIRMATION"


class AgentState(str, Enum):
    IDLE = "IDLE"
    PLAN_CREATED = "PLAN_CREATED"
    ES01_DISPATCHED = "ES01_DISPATCHED"
    ES01_COMPLETE = "ES01_COMPLETE"
    ES02_DISPATCHED = "ES02_DISPATCHED"
    ES02_COMPLETE = "ES02_COMPLETE"
    SAFETY_CHECK = "SAFETY_CHECK"
    AWAITING_CONFIRMATION = "AWAITING_CONFIRMATION"
    RESULT_APPROVED = "RESULT_APPROVED"
    RECOVERY_ACTIVE = "RECOVERY_ACTIVE"
    FALLBACK = "FALLBACK"
    DEGRADED = "DEGRADED"
    DONE = "DONE"
    FAILED = "FAILED"


class ProviderName(str, Enum):
    GEMINI = "gemini"
    GROQ = "groq"
    OPENROUTER = "openrouter"
    OLLAMA = "ollama"
    DETERMINISTIC = "deterministic"
    NONE = "none"


class RecoveryLevel(int, Enum):
    RETRY = 1
    SECONDARY_CLOUD = 2
    OLLAMA_LOCAL = 3
    DETERMINISTIC_FALLBACK = 4
    SAFE_DEGRADATION = 5


# ── Shared ────────────────────────────────────────────────────────────────────

class ErrorResponse(BaseModel):
    error_code: str
    message: str
    detail: str | None = None
    request_id: str | None = None


class HealthStatus(BaseModel):
    status: str  # ok | degraded | down
    component: str
    detail: str | None = None


# ── Sessions ──────────────────────────────────────────────────────────────────

class SessionCreate(BaseModel):
    user_id: str | None = None
    target_language: str = "en-IN"


class SessionResponse(BaseModel):
    id: str
    user_id: str | None
    target_language: str
    status: str
    started_at: datetime

    model_config = {"from_attributes": True}


# ── Recognition ───────────────────────────────────────────────────────────────

class RecognitionCandidate(BaseModel):
    sign_id: str
    label: str
    confidence: float = Field(ge=0.0, le=1.0)


class RecognitionRequest(BaseModel):
    session_id: str
    frames_b64: list[str] = Field(description="Base64-encoded JPEG frames — no raw video stored")
    target_sign_language: str = "ISL"


class RecognitionResult(BaseModel):
    recognition_id: str
    status: RecognitionStatus
    candidates: list[RecognitionCandidate] = []
    best_match: RecognitionCandidate | None = None
    confidence: float = 0.0
    sign_sequence: list[str] = []
    model_version: str | None = None
    metadata: dict[str, Any] = {}

    @field_validator("confidence")
    @classmethod
    def clamp_confidence(cls, v: float) -> float:
        return max(0.0, min(1.0, v))


# ── Intermediate Linguistic Representation ────────────────────────────────────

class IntermediateLinguisticRepresentation(BaseModel):
    """
    ILR carries the semantic meaning of a sign sequence before target-language
    sentence generation. Never overwritten by agent-generated information.
    """
    sign_sequence: list[str]
    semantic_roles: dict[str, str] = {}  # e.g. {"agent": "I", "action": "want", "object": "water"}
    tense: str | None = None
    polarity: str | None = None  # affirmative | negative
    modality: str | None = None  # factual | request | question
    context_notes: str | None = None
    source_confidence: float = 0.0


# ── Translation ───────────────────────────────────────────────────────────────

class TranslationRequest(BaseModel):
    session_id: str
    recognition_id: str
    target_language: str = "en-IN"
    locality_state: str | None = None
    locality_consent: bool = False


class TranslationResult(BaseModel):
    translation_id: str
    status: TranslationStatus
    ilr: IntermediateLinguisticRepresentation | None = None
    raw_text: str | None = None          # LLM output before verification
    verified_text: str | None = None     # post-verification final text
    tts_ready_text: str | None = None
    target_language: str = "en-IN"
    confidence: float = 0.0
    provider_used: ProviderName = ProviderName.NONE
    is_verified: bool = False
    metadata: dict[str, Any] = {}


# ── Verification ──────────────────────────────────────────────────────────────

class VerificationResult(BaseModel):
    verification_id: str
    verdict: VerificationVerdict
    checks_passed: list[str] = []
    checks_failed: list[str] = []
    rejection_reason: str | None = None
    confidence_after_verification: float = 0.0


# ── Preferences ───────────────────────────────────────────────────────────────

class LocalityUpdate(BaseModel):
    state: str | None = None
    district: str | None = None
    language_hint: str | None = None
    consent_given: bool = False


class PreferencesResponse(BaseModel):
    preferred_language: str
    locality_consent: bool
    aac_grid_size: str
    high_contrast: bool
    speech_rate: float
    speech_pitch: float
    speech_volume: float

    model_config = {"from_attributes": True}


class PreferencesUpdate(BaseModel):
    preferred_language: str | None = None
    aac_grid_size: str | None = None
    high_contrast: bool | None = None
    speech_rate: float | None = None
    speech_pitch: float | None = None
    speech_volume: float | None = None


# ── Feedback ──────────────────────────────────────────────────────────────────

class FeedbackSubmit(BaseModel):
    session_id: str | None = None
    translation_record_id: str | None = None
    rating: int | None = Field(default=None, ge=1, le=5)
    correct_translation: str | None = None
    comment: str | None = None


# ── Eye tracking and communication ───────────────────────────────────────────

class CalibrationSample(BaseModel):
    targetX: float
    targetY: float
    gazeX: float
    gazeY: float
    confidence: float = Field(ge=0.0, le=1.0)
    timestamp: int


class CalibrationProfile(BaseModel):
    calibrationStatus: Literal["not_started", "in_progress", "completed"]
    gridSize: str = "4x4"
    dwellDuration: int = Field(default=1500, ge=300, le=10000)
    trackingMode: str = "face"
    profileVersion: int = 1
    completedAt: str | None = None
    samples: list[CalibrationSample] = []
    validationScore: float | None = Field(default=None, ge=0.0, le=1.0)
    confirmSelections: bool = True


class GazeSettings(BaseModel):
    dwellDuration: int = Field(default=1500, ge=300, le=10000)
    gridSize: str = "4x4"
    confirmSelections: bool = True
    selectionCooldownMs: int = Field(default=900, ge=0, le=10000)
    stabilityThreshold: float = Field(default=0.055, ge=0.0, le=1.0)


class CommunicationRequest(BaseModel):
    selections: list[str]
    target_language: str = "en-IN"
    allow_ai_suggestions: bool = False


class CommunicationResult(BaseModel):
    message: str
    source: Literal["deterministic", "ai", "fallback"]
    status: Literal["pending_confirmation", "confirmed", "needs_confirmation"]
    suggestions: list[str] = []


# ── Health ────────────────────────────────────────────────────────────────────

class HealthResponse(BaseModel):
    status: str
    version: str = "1.0.0"
    components: list[HealthStatus] = []


class ProviderHealthResponse(BaseModel):
    providers: dict[str, HealthStatus]


class ModelHealthResponse(BaseModel):
    models: dict[str, HealthStatus]


# ── WebSocket messages ────────────────────────────────────────────────────────

class WSFrameMessage(BaseModel):
    type: str = "frame"
    session_id: str
    frame_b64: str
    frame_index: int


class WSRecognitionUpdate(BaseModel):
    type: str = "recognition_update"
    recognition_id: str
    status: RecognitionStatus
    partial_candidates: list[RecognitionCandidate] = []
    confidence: float = 0.0
    is_final: bool = False

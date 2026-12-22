/**
 * TapTalk frontend types — mirroring backend Pydantic schemas.
 */

export type RecognitionStatus =
  | "SUCCESS"
  | "MODEL_NOT_CONFIGURED"
  | "LOW_CONFIDENCE"
  | "QUALITY_FAILED"
  | "INSUFFICIENT_FRAMES"
  | "ERROR";

export type TranslationStatus =
  | "SUCCESS"
  | "INSUFFICIENT_INPUT"
  | "VALIDATION_FAILED"
  | "PROVIDER_UNAVAILABLE"
  | "SAFETY_REJECTED"
  | "ERROR";

export type VerificationVerdict = "APPROVED" | "REJECTED" | "NEEDS_CONFIRMATION";

export type ProviderName = "gemini" | "groq" | "openrouter" | "ollama" | "deterministic" | "none";

export type SupportedLanguage = "en-IN" | "hi-IN" | "te-IN";

export interface RecognitionCandidate {
  sign_id: string;
  label: string;
  confidence: number;
}

export interface RecognitionResult {
  recognition_id: string;
  status: RecognitionStatus;
  candidates: RecognitionCandidate[];
  best_match: RecognitionCandidate | null;
  confidence: number;
  sign_sequence: string[];
  model_version: string | null;
  metadata: Record<string, unknown>;
}

export interface ILR {
  sign_sequence: string[];
  semantic_roles: Record<string, string>;
  tense: string | null;
  polarity: string | null;
  modality: string | null;
  context_notes: string | null;
  source_confidence: number;
}

export interface TranslationResult {
  translation_id: string;
  status: TranslationStatus;
  ilr: ILR | null;
  raw_text: string | null;
  verified_text: string | null;
  tts_ready_text: string | null;
  target_language: SupportedLanguage;
  confidence: number;
  provider_used: ProviderName;
  is_verified: boolean;
  metadata: Record<string, unknown>;
}

export interface VerificationResult {
  verification_id: string;
  verdict: VerificationVerdict;
  checks_passed: string[];
  checks_failed: string[];
  rejection_reason: string | null;
  confidence_after_verification: number;
}

export interface UserPreferences {
  preferred_language: SupportedLanguage;
  locality_consent: boolean;
  aac_grid_size: string;
  high_contrast: boolean;
  speech_rate: number;
  speech_pitch: number;
  speech_volume: number;
}

// AAC types
export interface AACCard {
  id: string;
  label: string;
  imageUrl?: string;
  category: string;
  isCustom?: boolean;
}

export interface AACCategory {
  id: string;
  name: string;
  color: string;
  cards: AACCard[];
}

export interface SentenceBuilderState {
  words: string[];
  language: SupportedLanguage;
}

export type GazeMode = "face";

export interface CalibrationSample {
  targetX: number;
  targetY: number;
  gazeX: number;
  gazeY: number;
  confidence: number;
  timestamp: number;
}

export interface CalibrationProfile {
  id: string;
  calibrationStatus: "not_started" | "in_progress" | "completed";
  gridSize: string;
  dwellDuration: number;
  trackingMode: GazeMode;
  profileVersion: number;
  completedAt: string | null;
  samples: CalibrationSample[];
  validationScore: number | null;
  confirmSelections: boolean;
  affine?: {
    x: [number, number, number];
    y: [number, number, number];
  };
}

export interface GazeSettings {
  dwellDuration: number;
  gridSize: string;
  confirmSelections: boolean;
  selectionCooldownMs: number;
  stabilityThreshold: number;
}

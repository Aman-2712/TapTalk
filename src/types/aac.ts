export type LanguageCode = "en" | "te" | "hi" | "ta" | "es";

export type GridSize = 2 | 3 | 4 | 5 | 6;

export type ContrastMode = "standard" | "high";

export type InteractionMode = "tap" | "dwell" | "scan";

export interface LocalizedText {
  en: string;
  te?: string;
  hi?: string;
  ta?: string;
  es?: string;
}

export interface AACCategory {
  id: string;
  label: LocalizedText;
  icon: string;
  order: number;
  isEmergency?: boolean;
}

export interface AACCard {
  id: string;
  categoryId: string;
  label: LocalizedText;
  phrase?: LocalizedText;
  icon?: string;
  emoji?: string;
  imageUrl?: string;
  audioDataUrl?: string;
  order: number;
  usageCount: number;
  isQuickNeed?: boolean;
}

export interface SpeechSettings {
  rate: number; // 0.5 - 1.8
  pitch: number; // 0.6 - 1.6
  volume: number; // 0 - 1
  wordPauseMs: number; // 0 - 600
  speakOnTap: boolean;
  voiceURI?: string;
}

export interface AccessibilityProfile {
  gridSize: GridSize;
  fontScale: number; // 0.9 - 1.5
  contrast: ContrastMode;
  interactionMode: InteractionMode;
  dwellTimeMs: number; // 400 - 2000
  scanIntervalMs: number; // 800 - 3000
  highVisibilityFocus: boolean;
}

export interface UsageLog {
  id?: number;
  timestamp: number;
  cardIds: string[];
  text: string;
  language: LanguageCode;
  tapsToExpress: number;
  durationMs: number;
  offline: boolean;
}

export interface EmergencyContact {
  id: string;
  name: string;
  relation: string;
  phone: string;
  email?: string;
  distanceM?: number;
  isDemo?: boolean;
  order: number;
}

export interface EyeGazeAffineMapping {
  x: [number, number, number];
  y: [number, number, number];
}

export interface EyeGazeVerificationResults {
  meanErrorPx: number;
  maxErrorPx: number;
  meanErrorThresholdPx: number;
  maxErrorThresholdPx: number;
  targetErrorsPx: number[];
  passed: boolean;
}

export interface EyeGazePolyMapping {
  meanX: number;
  meanY: number;
  x: [number, number, number, number, number, number];
  y: [number, number, number, number, number, number];
}

export interface EyeGazeProfile {
  id: string;
  valid: boolean;
  mapping: EyeGazeAffineMapping;
  poly?: EyeGazePolyMapping;
  baselineHead?: {
    x: number;
    y: number;
    width: number;
  };
  verification: EyeGazeVerificationResults;
  recommendedMode?: "binocular" | "left" | "right" | "squint-single" | "head-pose";
  viewport: {
    width: number;
    height: number;
  };
  gridSize: GridSize;
  cameraDeviceId: string | null;
  completedAt: string;
  sampleMetadata: {
    calibrationTargetCount: number;
    verificationTargetCount: number;
    samplesPerCalibrationTarget: number[];
    samplesPerVerificationTarget: number[];
  };
}

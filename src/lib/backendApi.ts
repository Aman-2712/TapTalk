/**
 * Unified Offline-First Adapter for the TapTalk FastAPI Expert Systems Backend.
 * Connects to ES-01 (Sign/Vision Recognition), ES-02 (Multilingual ILR Translation),
 * Safety Verification Engine, Eye-Gaze Profile Sync, and Communication Expert.
 *
 * Gracefully degrades to local deterministic execution when the backend server
 * is offline or unreachable so TapTalk remains 100% usable without internet.
 */

import type { EyeGazeProfile, LanguageCode } from "@/types/aac";

const API_BASE =
  (typeof process !== "undefined" && process.env.NEXT_PUBLIC_API_URL) ||
  "http://localhost:8000/api/v1";

export type BackendConnectionState = "online" | "offline" | "checking";

export interface BackendHealthStatus {
  state: BackendConnectionState;
  latencyMs?: number;
  baseUrl: string;
  checkedAt: string;
  detail?: string;
}

export interface ExpertSystemDescriptor {
  id: string;
  name: string;
  role: string;
  endpoint: string;
  modulePath: string;
  fallbackMode: string;
}

export const EXPERT_SYSTEMS_CATALOG: ExpertSystemDescriptor[] = [
  {
    id: "es-01",
    name: "Expert System 01 — Vision & Sign Pipeline",
    role: "Frame ingestion, landmark extraction, static/dynamic classification & confidence gating.",
    endpoint: "/api/v1/recognition",
    modulePath: "backend/app/expert_system_01/",
    fallbackMode: "On-device MediaPipe FaceLandmarker + BlinkEngine",
  },
  {
    id: "es-02",
    name: "Expert System 02 — Multilingual ILR Engine",
    role: "Grammar validation, ILR building, English/Telugu/Hindi translation & output synthesis.",
    endpoint: "/api/v1/translation",
    modulePath: "backend/app/expert_system_02/",
    fallbackMode: "Local trilingual vocabulary + Web Speech API",
  },
  {
    id: "safety",
    name: "Safety & Audit Engine",
    role: "Confidence thresholds, translation integrity, output policy & incident logging.",
    endpoint: "/api/v1/verification",
    modulePath: "backend/app/safety/",
    fallbackMode: "Client confirmation gate + 5s/10s repeat alarm",
  },
  {
    id: "comm-eye",
    name: "Eye-Gaze & Communication API",
    role: "Persists calibration profiles, dwell settings, custom vocabulary & saved phrases.",
    endpoint: "/api/v1/eye/calibration",
    modulePath: "backend/app/api/v1/eye_tracking.py",
    fallbackMode: "IndexedDB (Dexie v3) offline profile store",
  },
];

async function fetchWithTimeout(
  url: string,
  options: RequestInit = {},
  timeoutMs = 4500
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        ...(options.headers ?? {}),
      },
    });
  } finally {
    clearTimeout(timer);
  }
}

export async function checkBackendHealth(): Promise<BackendHealthStatus> {
  const started = performance.now();
  try {
    const res = await fetchWithTimeout(`${API_BASE}/health`, { method: "GET" }, 1800);
    const latencyMs = Math.round(performance.now() - started);
    if (res.ok) {
      return {
        state: "online",
        latencyMs,
        baseUrl: API_BASE,
        checkedAt: new Date().toISOString(),
        detail: "FastAPI Expert Systems reachable",
      };
    }
    return {
      state: "offline",
      latencyMs,
      baseUrl: API_BASE,
      checkedAt: new Date().toISOString(),
      detail: `HTTP ${res.status} — running local offline engine`,
    };
  } catch {
    return {
      state: "offline",
      baseUrl: API_BASE,
      checkedAt: new Date().toISOString(),
      detail: "Offline-first mode active (backend not running on port 8000)",
    };
  }
}

export interface CommunicationConstructResult {
  message: string;
  source: "backend-expert" | "local-deterministic";
  suggestions: string[];
}

const LOCAL_LABELS: Record<string, string> = {
  I: "I",
  YOU: "you",
  NEED: "need",
  WANT: "want",
  WATER: "water",
  FOOD: "food",
  HELP: "help",
  PAIN: "pain",
  MEDICINE: "medicine",
  RESTROOM: "restroom",
  HOME: "home",
  HOSPITAL: "hospital",
  YES: "yes",
  NO: "no",
};

export async function constructAdaptiveMessage(
  selections: string[],
  language: LanguageCode,
  allowAiSuggestions = true
): Promise<CommunicationConstructResult> {
  const clean = selections.map((s) => s.trim()).filter(Boolean);
  if (clean.length === 0) {
    return { message: "", source: "local-deterministic", suggestions: [] };
  }

  try {
    const res = await fetchWithTimeout(`${API_BASE}/communication/construct`, {
      method: "POST",
      body: JSON.stringify({
        selections: clean,
        target_language: language === "te" ? "te-IN" : language === "hi" ? "hi-IN" : "en-IN",
        allow_ai_suggestions: allowAiSuggestions,
      }),
    });
    if (res.ok) {
      const data = (await res.json()) as { message?: string; suggestions?: string[] };
      if (data.message) {
        return {
          message: data.message,
          source: "backend-expert",
          suggestions: Array.isArray(data.suggestions) ? data.suggestions : [],
        };
      }
    }
  } catch {
    // Graceful local fallback
  }

  const words = clean.map((item) => LOCAL_LABELS[item.toUpperCase()] ?? item);
  const raw = words.join(" ").replace(/\s+/g, " ").trim();
  const formatted =
    raw.charAt(0).toUpperCase() +
    raw.slice(1) +
    (/[.!?]$/.test(raw) ? "" : ".");

  return {
    message: formatted,
    source: "local-deterministic",
    suggestions: [],
  };
}

export async function syncEyeGazeProfileToBackend(
  profile: EyeGazeProfile,
  userId?: string
): Promise<boolean> {
  try {
    const query = userId ? `?user_id=${encodeURIComponent(userId)}` : "";
    const res = await fetchWithTimeout(`${API_BASE}/eye/calibration${query}`, {
      method: "PUT",
      body: JSON.stringify({
        calibrationStatus: profile.valid ? "completed" : "not_started",
        gridSize: profile.gridSize,
        dwellDuration: 900,
        trackingMode: "webcam",
        profileVersion: 1,
        completedAt: profile.completedAt,
        validationScore: Math.max(
          0,
          Math.min(
            1,
            1 -
              profile.verification.meanErrorPx /
                Math.max(1, profile.verification.maxErrorThresholdPx)
          )
        ),
        confirmSelections: true,
        samples: [],
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function syncUserAdaptability(
  userId: string,
  payload: {
    displayName: string;
    preferredLanguage: string;
    blinkMode: string;
    confirmMode: string;
    dwellMs: number;
    repeatSeconds: number;
    baselineHead?: Record<string, unknown>;
    calibrationPoly?: Record<string, unknown>;
    customNeeds?: unknown[];
    contacts?: { id: string; name: string; relation: string; phone: string; order: number }[];
  }
): Promise<boolean> {
  try {
    const res = await fetchWithTimeout(
      `${API_BASE}/adaptability/${encodeURIComponent(userId)}`,
      {
        method: "PUT",
        body: JSON.stringify({
          display_name: payload.displayName,
          preferred_language: payload.preferredLanguage,
          blink_mode: payload.blinkMode,
          confirm_mode: payload.confirmMode,
          dwell_ms: payload.dwellMs,
          repeat_seconds: payload.repeatSeconds,
          baseline_head: payload.baselineHead ?? {},
          calibration_poly: payload.calibrationPoly ?? {},
          custom_needs: payload.customNeeds ?? [],
          contacts: (payload.contacts ?? []).map((c, idx) => ({
            id: c.id,
            name: c.name,
            relation: c.relation,
            phone: c.phone,
            order_index: c.order || idx + 1,
          })),
        }),
      }
    );
    return res.ok;
  } catch {
    return false;
  }
}

export interface AlertChannelStatus {
  channel: string;
  status: "SENT" | "NOT_CONFIGURED" | "FAILED" | "OFFLINE";
  detail: string;
}

export async function dispatchBackendAlert(payload: {
  needLabel: string;
  spokenMessage: string;
  chimePattern: string;
  source: string;
  contacts: { name: string; phone: string }[];
}): Promise<AlertChannelStatus[]> {
  try {
    const res = await fetchWithTimeout(`${API_BASE}/alerts/dispatch`, {
      method: "POST",
      body: JSON.stringify({
        need_label: payload.needLabel,
        spoken_message: payload.spokenMessage,
        chime_pattern: payload.chimePattern,
        source: payload.source,
        contacts: payload.contacts,
      }),
    });
    if (res.ok) {
      const data = (await res.json()) as { channels?: AlertChannelStatus[] };
      if (Array.isArray(data.channels)) return data.channels;
    }
  } catch {
    // Graceful local fallback
  }
  return [
    {
      channel: "local_alarm",
      status: "OFFLINE",
      detail: "FastAPI backend unreachable — running local siren & OS alerts",
    },
  ];
}

export interface VisualInteractionEvaluation {
  targetCell: string | null;
  confidence: number;
  dwellCompleted: boolean;
  selectionStatus: "none" | "dwell_progress" | "pending_confirmation" | "confirmed";
  trackingStatus: "tracking" | "lost";
}

export function evaluateVisualInteraction(
  targetCell: string | null,
  gazeConfidence: number,
  dwellCompleted: boolean,
  validationScore = 0.85,
  confirmSelections = true
): VisualInteractionEvaluation {
  const confidence = targetCell
    ? Math.max(0, Math.min(1, gazeConfidence * 0.7 + validationScore * 0.3))
    : 0;
  return {
    targetCell,
    confidence,
    dwellCompleted,
    selectionStatus: !dwellCompleted
      ? targetCell
        ? "dwell_progress"
        : "none"
      : confirmSelections
      ? "pending_confirmation"
      : "confirmed",
    trackingStatus: gazeConfidence >= 0.5 ? "tracking" : "lost",
  };
}

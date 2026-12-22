import type {
  RecognitionResult,
  TranslationResult,
  SupportedLanguage,
  CalibrationProfile,
  GazeSettings,
} from "@/types";

const BASE_URL = "/api/v1";

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options?.headers ?? {}),
    },
  });
  if (!response.ok) {
    const detail = await response.text();
    throw new Error(detail || `Request failed: ${response.status}`);
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export async function getHealth() {
  return request<{ status: string }>("/health");
}

export async function createSession(body: { user_id?: string; target_language: SupportedLanguage }) {
  return request<{ id: string; user_id: string | null; target_language: SupportedLanguage; status: string; started_at: string }>(
    "/sessions",
    { method: "POST", body: JSON.stringify(body) }
  );
}

export async function submitRecognition(body: {
  session_id: string;
  frames_b64: string[];
  target_sign_language?: string;
}) {
  return request<RecognitionResult>("/recognition", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export async function submitTranslation(body: {
  session_id: string;
  recognition_id: string;
  target_language: SupportedLanguage;
  locality_state?: string;
  locality_consent?: boolean;
}) {
  return request<TranslationResult>("/translation", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export async function getCalibration(userId?: string) {
  const query = userId ? `?user_id=${encodeURIComponent(userId)}` : "";
  return request<CalibrationProfile>(`/eye/calibration${query}`);
}

export async function saveCalibration(profile: CalibrationProfile, userId?: string) {
  const query = userId ? `?user_id=${encodeURIComponent(userId)}` : "";
  return request<CalibrationProfile>(`/eye/calibration${query}`, {
    method: "PUT",
    body: JSON.stringify(profile),
  });
}

export async function getGazeSettings(userId?: string) {
  const query = userId ? `?user_id=${encodeURIComponent(userId)}` : "";
  return request<GazeSettings>(`/eye/settings${query}`);
}

export async function saveGazeSettings(settings: GazeSettings, userId?: string) {
  const query = userId ? `?user_id=${encodeURIComponent(userId)}` : "";
  return request<GazeSettings>(`/eye/settings${query}`, {
    method: "PUT",
    body: JSON.stringify(settings),
  });
}

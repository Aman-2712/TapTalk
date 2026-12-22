/**
 * Zustand stores for TapTalk application state.
 */

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type {
  RecognitionResult,
  TranslationResult,
  UserPreferences,
  SupportedLanguage,
  AACCard,
  GazeSettings,
} from "@/types";

// ── Preferences store ────────────────────────────────────────────────────────

interface PreferencesStore extends UserPreferences {
  setLanguage: (lang: SupportedLanguage) => void;
  setHighContrast: (v: boolean) => void;
  setGridSize: (size: string) => void;
  setSpeechRate: (rate: number) => void;
  setSpeechPitch: (pitch: number) => void;
  setSpeechVolume: (vol: number) => void;
  setLocalityConsent: (v: boolean) => void;
}

export const usePreferences = create<PreferencesStore>()(
  persist(
    (set) => ({
      preferred_language: "en-IN",
      locality_consent: false,
      aac_grid_size: "4x4",
      high_contrast: false,
      speech_rate: 1.0,
      speech_pitch: 1.0,
      speech_volume: 1.0,
      setLanguage: (lang) => set({ preferred_language: lang }),
      setHighContrast: (v) => set({ high_contrast: v }),
      setGridSize: (size) => set({ aac_grid_size: size }),
      setSpeechRate: (rate) => set({ speech_rate: rate }),
      setSpeechPitch: (pitch) => set({ speech_pitch: pitch }),
      setSpeechVolume: (vol) => set({ speech_volume: vol }),
      setLocalityConsent: (v) => set({ locality_consent: v }),
    }),
    { name: "taptalk-preferences" }
  )
);

// ── Sentence builder store ────────────────────────────────────────────────────

interface SentenceStore {
  words: string[];
  append: (word: string) => void;
  remove: (index: number) => void;
  clear: () => void;
  speak: () => void;
}

export const useSentenceBuilder = create<SentenceStore>()((set, get) => ({
  words: [],
  append: (word) => set((s) => ({ words: [...s.words, word] })),
  remove: (index) => set((s) => ({ words: s.words.filter((_, i) => i !== index) })),
  clear: () => set({ words: [] }),
  speak: () => {
    const { words } = get();
    if (typeof window === "undefined" || !words.length) return;
    const prefs = usePreferences.getState();
    const utterance = new SpeechSynthesisUtterance(words.join(" "));
    utterance.lang = prefs.preferred_language;
    utterance.rate = prefs.speech_rate;
    utterance.pitch = prefs.speech_pitch;
    utterance.volume = prefs.speech_volume;
    window.speechSynthesis.speak(utterance);
  },
}));

// ── Recognition / Translation store ─────────────────────────────────────────

type ConnectionStatus = "connected" | "disconnected" | "error";

interface SignStore {
  sessionId: string | null;
  recognitionResult: RecognitionResult | null;
  translationResult: TranslationResult | null;
  backendStatus: ConnectionStatus;
  isRecognizing: boolean;
  isTranslating: boolean;
  confirmationPending: boolean;
  setSession: (id: string) => void;
  setRecognition: (r: RecognitionResult | null) => void;
  setTranslation: (t: TranslationResult | null) => void;
  setBackendStatus: (s: ConnectionStatus) => void;
  setRecognizing: (v: boolean) => void;
  setTranslating: (v: boolean) => void;
  setConfirmationPending: (v: boolean) => void;
  reset: () => void;
}

export const useSignStore = create<SignStore>()((set) => ({
  sessionId: null,
  recognitionResult: null,
  translationResult: null,
  backendStatus: "disconnected",
  isRecognizing: false,
  isTranslating: false,
  confirmationPending: false,
  setSession: (id) => set({ sessionId: id }),
  setRecognition: (r) => set({ recognitionResult: r }),
  setTranslation: (t) => set({ translationResult: t }),
  setBackendStatus: (s) => set({ backendStatus: s }),
  setRecognizing: (v) => set({ isRecognizing: v }),
  setTranslating: (v) => set({ isTranslating: v }),
  setConfirmationPending: (v) => set({ confirmationPending: v }),
  reset: () => set({
    recognitionResult: null,
    translationResult: null,
    isRecognizing: false,
    isTranslating: false,
    confirmationPending: false,
  }),
}));

// ── Eye-gaze interaction store ───────────────────────────────────────────────

interface EyeStore {
  gaze: { x: number; y: number; confidence: number; normalizedX?: number; normalizedY?: number } | null;
  trackingStatus: "off" | "starting" | "tracking" | "lost";
  targetCell: string | null;
  dwellProgress: number;
  pendingSelection: string | null;
  settings: GazeSettings;
  setGaze: (gaze: { x: number; y: number; confidence: number; normalizedX?: number; normalizedY?: number } | null) => void;
  setTrackingStatus: (status: "off" | "starting" | "tracking" | "lost") => void;
  setTargetCell: (targetCell: string | null) => void;
  setDwellProgress: (progress: number) => void;
  setPendingSelection: (selection: string | null) => void;
  setSettings: (settings: Partial<GazeSettings>) => void;
  resetSelection: () => void;
}

export const useEyeStore = create<EyeStore>()((set) => ({
  gaze: null,
  trackingStatus: "off",
  targetCell: null,
  dwellProgress: 0,
  pendingSelection: null,
  settings: {
    dwellDuration: 1500,
    gridSize: "4x4",
    confirmSelections: true,
    selectionCooldownMs: 900,
    stabilityThreshold: 0.055,
  },
  setGaze: (gaze) => set({ gaze }),
  setTrackingStatus: (trackingStatus) => set({ trackingStatus }),
  setTargetCell: (targetCell) => set({ targetCell }),
  setDwellProgress: (dwellProgress) => set({ dwellProgress }),
  setPendingSelection: (pendingSelection) => set({ pendingSelection }),
  setSettings: (settings) => set((state) => ({
    settings: { ...state.settings, ...settings },
  })),
  resetSelection: () => set({
    targetCell: null,
    dwellProgress: 0,
    pendingSelection: null,
  }),
}));

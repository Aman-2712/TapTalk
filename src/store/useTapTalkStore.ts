"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type {
  AACCard,
  AccessibilityProfile,
  LanguageCode,
  SpeechSettings,
} from "@/types/aac";

export type UserRole = "individual" | "caregiver" | "clinician";

export interface TapTalkUser {
  name: string;
  email: string;
  role: UserRole;
}

export interface AlertNeed {
  label: string;
  message: string;
  triggeredAt: number;
}

interface TapTalkState {
  language: LanguageCode;
  activeCategoryId: string;
  sentenceStrip: AACCard[];
  caregiverUnlocked: boolean;
  isOnline: boolean;
  speech: SpeechSettings;
  accessibility: AccessibilityProfile;
  user: TapTalkUser | null;
  lastAlertNeed: AlertNeed | null;
  setLanguage: (lang: LanguageCode) => void;
  setActiveCategory: (id: string) => void;
  addToSentence: (card: AACCard) => void;
  removeLastFromSentence: () => void;
  clearSentence: () => void;
  setCaregiverUnlocked: (unlocked: boolean) => void;
  setOnline: (online: boolean) => void;
  updateSpeech: (partial: Partial<SpeechSettings>) => void;
  updateAccessibility: (partial: Partial<AccessibilityProfile>) => void;
  setUser: (user: TapTalkUser | null) => void;
  logout: () => void;
  triggerAlertNeed: (label: string, message: string) => void;
}

export const useTapTalkStore = create<TapTalkState>()(
  persist(
    (set) => ({
      language: "en",
      activeCategoryId: "needs",
      sentenceStrip: [],
      caregiverUnlocked: false,
      isOnline: true,
      speech: {
        rate: 0.95,
        pitch: 1.0,
        volume: 1.0,
        wordPauseMs: 120,
        speakOnTap: true,
      },
      accessibility: {
        gridSize: 3,
        fontScale: 1,
        contrast: "standard",
        interactionMode: "tap",
        dwellTimeMs: 900,
        scanIntervalMs: 1400,
        highVisibilityFocus: true,
      },
      user: null,
      lastAlertNeed: null,
      setLanguage: (language) => set({ language }),
      setActiveCategory: (activeCategoryId) => set({ activeCategoryId }),
      addToSentence: (card) =>
        set((state) => ({ sentenceStrip: [...state.sentenceStrip, card] })),
      removeLastFromSentence: () =>
        set((state) => ({ sentenceStrip: state.sentenceStrip.slice(0, -1) })),
      clearSentence: () => set({ sentenceStrip: [] }),
      setCaregiverUnlocked: (caregiverUnlocked) => set({ caregiverUnlocked }),
      setOnline: (isOnline) => set({ isOnline }),
      updateSpeech: (partial) =>
        set((state) => ({ speech: { ...state.speech, ...partial } })),
      updateAccessibility: (partial) =>
        set((state) => ({
          accessibility: { ...state.accessibility, ...partial },
        })),
      setUser: (user) => set({ user }),
      logout: () => set({ user: null }),
      triggerAlertNeed: (label, message) =>
        set({
          lastAlertNeed: {
            label,
            message,
            triggeredAt: Date.now(),
          },
        }),
    }),
    {
      name: "taptalk-settings-v1",
      partialize: (state) => ({
        language: state.language,
        speech: state.speech,
        accessibility: state.accessibility,
        user: state.user,
      }),
    }
  )
);

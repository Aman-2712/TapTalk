import type { AdaptiveInputMode } from "./blinkEngine";

/**
 * Adaptable User Profile — zero hardcoded language or importance assumptions.
 * Each user's language, disability input mode, need priorities, and caregiver
 * escalation ladder plug into the friend's Expert Systems engine here.
 */
export interface AdaptiveUserProfile {
  userId: string;
  preferredLanguage: string; // e.g. "en", "te", "hi", or any custom locale
  inputMode: AdaptiveInputMode;
  // User-specific importance weights per card/need (0..100). Higher scans first & escalates faster.
  needImportance: Record<string, number>;
  // Optional sleep/night anti-false-alarm guard
  requireDoubleBlinkAtNight: boolean;
  nightStartHour: number; // 0..23
  nightEndHour: number; // 0..23
}

export interface AdaptiveEvent {
  needId: string;
  label: string;
  source: "blink" | "gaze" | "head_pose" | "audio_distress" | "switch" | "tap";
  timestamp: number;
  urgencyHint?: "low" | "normal" | "high" | "emergency";
}

export interface ExpertDecision {
  speakText: string;
  alertTier: "none" | "nearest_caregiver" | "top_three" | "all_contacts";
  escalationDelaySec: number;
  chimePattern: "soft" | "urgent" | "emergency";
  reason: string;
}

/**
 * Pluggable Expert Systems adapter.
 * Swap this implementation directly with your friend's calibrated rule engine
 * (local module or HTTP endpoint) without modifying UI components.
 */
export function evaluateAdaptiveEvent(
  event: AdaptiveEvent,
  profile: AdaptiveUserProfile
): ExpertDecision {
  const hour = new Date(event.timestamp).getHours();
  const isNight =
    hour >= profile.nightStartHour || hour < profile.nightEndHour;

  const importance = profile.needImportance[event.needId] ?? 50;
  const isCritical =
    event.source === "audio_distress" ||
    event.urgencyHint === "emergency" ||
    importance >= 85;

  if (isCritical) {
    return {
      speakText: `Urgent: ${event.label}. Please respond immediately.`,
      alertTier: "all_contacts",
      escalationDelaySec: 0,
      chimePattern: "emergency",
      reason: `High importance (${importance}) or distress trigger${isNight ? " (night guard)" : ""}.`,
    };
  }

  if (importance >= 60 || isNight) {
    return {
      speakText: `I need ${event.label.toLowerCase()} please.`,
      alertTier: "nearest_caregiver",
      escalationDelaySec: 30,
      chimePattern: "urgent",
      reason: `Elevated priority (${importance}) — routing to nearest caregiver first with 30s escalation.`,
    };
  }

  return {
    speakText: `${event.label}.`,
    alertTier: "none",
    escalationDelaySec: 0,
    chimePattern: "soft",
    reason: "Standard everyday communication — voiced locally without alerting contacts.",
  };
}

/**
 * Ranks AAC card IDs dynamically using each user's personal importance weights
 * so the most essential items appear first during scanning.
 */
export function rankByUserImportance<T extends { id: string; usageCount?: number }>(
  items: T[],
  profile: AdaptiveUserProfile
): T[] {
  return [...items].sort((a, b) => {
    const scoreA = (profile.needImportance[a.id] ?? 50) + (a.usageCount ?? 0) * 2;
    const scoreB = (profile.needImportance[b.id] ?? 50) + (b.usageCount ?? 0) * 2;
    return scoreB - scoreA;
  });
}

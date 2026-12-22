import type { CalibrationProfile } from "@/types";

export interface VisualInteractionOutput {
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
  profile: CalibrationProfile | null,
  confirmSelections: boolean
): VisualInteractionOutput {
  const calibrationConfidence = profile?.validationScore ?? 0;
  const confidence = targetCell
    ? Math.max(0, Math.min(1, gazeConfidence * 0.7 + calibrationConfidence * 0.3))
    : 0;

  const trackingStatus = gazeConfidence >= 0.5 ? "tracking" : "lost";
  return {
    targetCell,
    confidence,
    dwellCompleted,
    selectionStatus: !dwellCompleted
      ? targetCell ? "dwell_progress" : "none"
      : confirmSelections ? "pending_confirmation" : "confirmed",
    trackingStatus,
  };
}

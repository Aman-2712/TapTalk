"use client";

import { useEffect, useRef, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/db";
import { useEyeStore, useSentenceBuilder, usePreferences } from "@/lib/store";
import { createFaceTracker, closeFaceTracker, processFaceTrackingResult } from "@/lib/eye-tracking";
import { DwellSelectionEngine } from "@/lib/dwell-selection";
import { evaluateVisualInteraction } from "@/lib/visual-interaction-expert";
import type { AACCard, CalibrationProfile } from "@/types";
import { mapGazeToViewport } from "@/lib/calibration-mapping";

const GRID_SIZES: Record<string, number> = {
  "2x2": 2, "3x3": 3, "4x4": 4, "5x5": 5, "6x6": 6,
};

export function GazeAACGrid() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const dwellRef = useRef<DwellSelectionEngine | null>(null);
  const cards = useLiveQuery(() => db.aacCards.toArray(), []);
  const profile = useLiveQuery(() => db.calibrationProfiles.get("default"), []);
  const { aac_grid_size } = usePreferences();
  const { append } = useSentenceBuilder();
  const {
    trackingStatus,
    targetCell,
    dwellProgress,
    pendingSelection,
    settings,
    setTrackingStatus,
    setGaze,
    setTargetCell,
    setDwellProgress,
    setPendingSelection,
  } = useEyeStore();
  const [active, setActive] = useState(false);

  useEffect(() => {
    dwellRef.current = new DwellSelectionEngine(
      settings.dwellDuration,
      settings.selectionCooldownMs,
      settings.stabilityThreshold
    );
  }, [settings.dwellDuration, settings.selectionCooldownMs, settings.stabilityThreshold]);

  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    let animationFrame = 0;

    async function start() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }

        const tracker = await createFaceTracker();
        const track = () => {
          if (cancelled || !videoRef.current || !gridRef.current) return;
          if (videoRef.current.readyState >= 2) {
            const frame = tracker.detectForVideo(videoRef.current, performance.now());
            const processed = processFaceTrackingResult(videoRef.current, frame);
            if (!processed) {
              setTrackingStatus("lost");
              setGaze(null);
              setTargetCell(null);
              setDwellProgress(0);
              dwellRef.current?.reset();
            } else {
              setTrackingStatus("tracking");
              setGaze(processed.gaze);

              const rect = gridRef.current.getBoundingClientRect();
              const mapped = mapGazeToViewport(
                profile as CalibrationProfile | null,
                processed.gaze.normalizedX,
                processed.gaze.normalizedY
              );
              if (!mapped) {
                setTargetCell(null);
                setDwellProgress(0);
                dwellRef.current?.reset();
              } else {
              const screenX = mapped.x;
              const screenY = mapped.y;
              const gridX = Math.max(rect.left, Math.min(rect.right - 1, screenX));
              const gridY = Math.max(rect.top, Math.min(rect.bottom - 1, screenY));

              const cols = GRID_SIZES[aac_grid_size] ?? 4;
              const rows = cols;
              const col = Math.floor(((gridX - rect.left) / rect.width) * cols);
              const row = Math.floor(((gridY - rect.top) / rect.height) * rows);
              const index = row * cols + col;
              const card = cards?.[index] as AACCard | undefined;
              const targetId = card?.id ?? null;

              setTargetCell(targetId);
              const result = dwellRef.current?.update({
                x: screenX,
                y: screenY,
                confidence: processed.gaze.confidence,
                targetId,
                timestamp: performance.now(),
              });
              setDwellProgress(result?.progress ?? 0);

              if (result?.completed && card) {
                evaluateVisualInteraction(
                  targetId,
                  processed.gaze.confidence,
                  true,
                  profile as CalibrationProfile | null,
                  settings.confirmSelections
                );
                if (settings.confirmSelections) {
                  setPendingSelection(card.id);
                } else {
                  append(card.label);
                }
              }
              }
            }
          }
          animationFrame = requestAnimationFrame(track);
        };
        animationFrame = requestAnimationFrame(track);
      } catch {
        setTrackingStatus("lost");
      }
    }

    start();
    return () => {
      cancelled = true;
      if (animationFrame) cancelAnimationFrame(animationFrame);
      streamRef.current?.getTracks().forEach((track) => track.stop());
      closeFaceTracker();
    };
  }, [active, aac_grid_size, cards, append, profile, settings.confirmSelections, settings.selectionCooldownMs, settings.dwellDuration, setGaze, setPendingSelection, setTargetCell, setDwellProgress, setTrackingStatus]);

  const cols = GRID_SIZES[aac_grid_size] ?? 4;
  const pendingCard = cards?.find((card) => card.id === pendingSelection);

  return (
    <div>
      <button className="aac-card mb-3 w-full" onClick={() => setActive((value) => !value)}>
        {active ? "Pause eye selection" : "Start eye selection"}
      </button>

      {active && (
        <div className="flex items-center gap-3 mb-3">
          <video ref={videoRef} muted playsInline className="w-28 h-20 rounded-lg bg-black object-cover" />
          <div>
            <strong>{trackingStatus === "tracking" ? "Gaze tracking" : "Tracking lost"}</strong>
            <div className="text-sm">{targetCell ? "Target detected" : "Look at a grid cell"}</div>
          </div>
        </div>
      )}

      {pendingCard && (
        <div className="fixed inset-x-4 bottom-4 z-50 rounded-xl border-2 border-blue-500 bg-white p-4 shadow-xl text-gray-900">
          <p className="font-bold">Confirm selection: {pendingCard.label}?</p>
          <div className="flex gap-2 mt-3">
            <button
              className="aac-card flex-1"
              onClick={() => {
                append(pendingCard.label);
                setPendingSelection(null);
              }}
            >
              Confirm
            </button>
            <button className="aac-card flex-1" onClick={() => setPendingSelection(null)}>Cancel</button>
          </div>
        </div>
      )}

      <div
        ref={gridRef}
        className="grid gap-3"
        style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
        role="grid"
        aria-label="Eye-controlled AAC communication board"
      >
        {cards?.map((card) => (
          <button
            key={card.id}
            className={card.category === "emergency" ? "aac-card-emergency relative" : "aac-card relative"}
            onClick={() => append(card.label)}
            style={targetCell === card.id ? { outline: "4px solid #2563eb", outlineOffset: "2px" } : undefined}
            aria-label={`Add ${card.label} to sentence`}
          >
            {targetCell === card.id && (
              <span
                className="absolute inset-x-2 bottom-1 h-2 rounded bg-blue-200 overflow-hidden"
                aria-hidden
              >
                <span className="block h-full bg-blue-600" style={{ width: `${dwellProgress * 100}%` }} />
              </span>
            )}
            <span className="text-2xl" aria-hidden>{card.category === "emergency" ? "🆘" : "💬"}</span>
            <span className="text-sm font-medium mt-1 text-center">{card.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

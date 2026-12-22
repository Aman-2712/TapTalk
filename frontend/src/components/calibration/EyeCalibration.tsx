"use client";

import { useEffect, useRef, useState } from "react";
import { createFaceTracker, closeFaceTracker, processFaceTrackingResult } from "@/lib/eye-tracking";
import { db } from "@/lib/db";
import { useEyeStore } from "@/lib/store";
import type { CalibrationProfile, CalibrationSample } from "@/types";
import { useRouter } from "next/navigation";
import { saveCalibration, saveGazeSettings } from "@/lib/api-client";

const STAGES = ["Camera", "Eyes", "Head & gaze", "Calibration", "Grid test", "Complete"];

export function EyeCalibration() {
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animationRef = useRef<number | null>(null);
  const samplesRef = useRef<CalibrationSample[]>([]);
  const [stage, setStage] = useState(0);
  const [status, setStatus] = useState("Requesting camera access…");
  const [faceVisible, setFaceVisible] = useState(false);
  const [irisVisible, setIrisVisible] = useState(false);
  const [targetIndex, setTargetIndex] = useState(0);
  const [trackingConfidence, setTrackingConfidence] = useState(0);
  const [gridSelected, setGridSelected] = useState<string | null>(null);
  const { settings, setSettings, setTrackingStatus, setGaze } = useEyeStore();

  const targets = [
    [8, 8], [50, 8], [92, 8],
    [8, 50], [50, 50], [92, 50],
    [8, 92], [50, 92], [92, 92],
  ];

  useEffect(() => {
    let cancelled = false;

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
        setStatus("Camera active. Position your face clearly in the preview.");

        const tracker = await createFaceTracker();
        const track = () => {
          if (cancelled || !videoRef.current) return;
          if (videoRef.current.readyState >= 2) {
            const frame = tracker.detectForVideo(videoRef.current, performance.now());
            const processed = processFaceTrackingResult(videoRef.current, frame);
            if (processed) {
              setFaceVisible(processed.faceVisible);
              setIrisVisible(processed.irisVisible);
              setTrackingConfidence(processed.gaze.confidence);
              setTrackingStatus("tracking");
              setGaze(processed.gaze);
            } else {
              setFaceVisible(false);
              setIrisVisible(false);
              setTrackingConfidence(0);
              setTrackingStatus("lost");
              setGaze(null);
            }
          }
          animationRef.current = requestAnimationFrame(track);
        };
        animationRef.current = requestAnimationFrame(track);
      } catch (error) {
        setStatus(error instanceof Error ? `Camera unavailable: ${error.message}` : "Camera unavailable.");
        setTrackingStatus("lost");
      }
    }

    start();
    return () => {
      cancelled = true;
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
      streamRef.current?.getTracks().forEach((track) => track.stop());
      closeFaceTracker();
    };
  }, [setGaze, setTrackingStatus]);

  async function collectSample() {
    const gaze = useEyeStore.getState().gaze;
    if (!gaze || trackingConfidence < 0.5) {
      setStatus("Tracking not stable. Look at the highlighted target and try again.");
      return;
    }
    const [x, y] = targets[targetIndex];
    samplesRef.current.push({
      targetX: x / 100,
      targetY: y / 100,
      gazeX: gaze.x / (videoRef.current?.clientWidth || 1),
      gazeY: gaze.y / (videoRef.current?.clientHeight || 1),
      confidence: gaze.confidence,
      timestamp: Date.now(),
    });

    if (targetIndex < targets.length - 1) {
      setTargetIndex((value) => value + 1);
      setStatus("Calibration sample recorded. Follow the next target.");
    } else {
      setStage(4);
      setStatus("Calibration samples collected. Test a 3×3 grid.");
    }
  }

  async function completeCalibration() {
    const scores = samplesRef.current.map((sample) => sample.confidence);
    const validationScore = scores.length
      ? scores.reduce((sum, score) => sum + score, 0) / scores.length
      : 0;
    if (validationScore < 0.55) {
      setStatus("Validation is still low. Recalibrate with improved lighting and position.");
      setStage(3);
      samplesRef.current = [];
      setTargetIndex(0);
      return;
    }

    const profile: CalibrationProfile = {
      id: "default",
      calibrationStatus: "completed",
      gridSize: settings.gridSize,
      dwellDuration: settings.dwellDuration,
      trackingMode: "face",
      profileVersion: 1,
      completedAt: new Date().toISOString(),
      samples: samplesRef.current,
      validationScore,
      confirmSelections: settings.confirmSelections,
    };
    await db.calibrationProfiles.put(profile);
    await db.gazeSettings.put({
      id: 1,
      ...settings,
    });
    try {
      await saveCalibration(profile);
      await saveGazeSettings({ ...settings });
    } catch {
      setStatus("Calibration saved locally. Backend synchronization will retry when connected.");
    }
    setStage(5);
  }

  return (
    <main className="min-h-screen p-4 md:p-8 max-w-5xl mx-auto">
      <div className="mb-6">
        <p className="text-sm font-semibold text-blue-700">Eye calibration</p>
        <h1 className="text-3xl font-bold">Prepare your gaze control</h1>
        <div className="flex flex-wrap gap-2 mt-4" aria-label="Calibration stages">
          {STAGES.map((name, index) => (
            <span key={name} className={`status-badge ${index === stage ? "bg-blue-100 text-blue-800" : "bg-gray-100"}`}>
              {index + 1}. {name}
            </span>
          ))}
        </div>
      </div>

      <section className="grid md:grid-cols-2 gap-6">
        <div>
          <video ref={videoRef} muted playsInline className="w-full aspect-video rounded-2xl bg-black object-cover" />
          <div className="mt-3 grid grid-cols-2 gap-2">
            <StatusCard label="Camera" value={streamRef.current ? "Ready" : "Waiting"} />
            <StatusCard label="Face" value={faceVisible ? "Detected" : "Not detected"} />
            <StatusCard label="Eyes" value={irisVisible ? "Tracking" : "Not visible"} />
            <StatusCard label="Confidence" value={`${Math.round(trackingConfidence * 100)}%`} />
          </div>
        </div>

        <div className="rounded-2xl border p-5 flex flex-col justify-between min-h-72">
          <div>
            <h2 className="text-xl font-bold mb-2">{STAGES[stage]}</h2>
            <p aria-live="polite" className="text-gray-700">{status}</p>

            {stage === 0 && (
              <button className="aac-card mt-6 w-full" onClick={() => setStage(1)}>Continue to eye check</button>
            )}
            {stage === 1 && (
              <button className="aac-card mt-6 w-full" disabled={!irisVisible} onClick={() => setStage(2)}>
                Continue to movement check
              </button>
            )}
            {stage === 2 && (
              <button className="aac-card mt-6 w-full" onClick={() => setStage(3)}>Start gaze calibration</button>
            )}
            {stage === 3 && (
              <>
                <div
                  className="relative h-64 mt-4 border rounded-xl"
                  aria-label={`Calibration target ${targetIndex + 1} of ${targets.length}`}
                >
                  <span
                    className="absolute h-10 w-10 -translate-x-1/2 -translate-y-1/2 rounded-full bg-blue-600 border-4 border-white shadow-lg"
                    style={{ left: `${targets[targetIndex][0]}%`, top: `${targets[targetIndex][1]}%` }}
                  />
                </div>
                <button className="aac-card mt-4 w-full" onClick={collectSample}>Record target</button>
              </>
            )}
            {stage === 4 && (
              <div>
                <div className="grid grid-cols-3 gap-2 mt-4">
                  {["top-left", "top", "top-right", "left", "center", "right", "bottom-left", "bottom", "bottom-right"].map((cell) => (
                    <button
                      key={cell}
                      className="aac-card h-20"
                      onClick={() => setGridSelected(cell)}
                      style={gridSelected === cell ? { outline: "4px solid #2563eb" } : undefined}
                    >
                      {cell}
                    </button>
                  ))}
                </div>
                <button className="aac-card mt-4 w-full" onClick={completeCalibration}>
                  {gridSelected ? "Complete calibration" : "Complete without grid selection"}
                </button>
              </div>
            )}
            {stage === 5 && (
              <button className="aac-card mt-6 w-full" onClick={() => router.push("/dashboard")}>
                Enter communication dashboard
              </button>
            )}
          </div>

          <label className="mt-6 text-sm flex flex-col gap-1">
            Dwell duration: {settings.dwellDuration} ms
            <input
              type="range"
              min={600}
              max={3000}
              step={100}
              value={settings.dwellDuration}
              onChange={(event) => setSettings({ dwellDuration: Number(event.target.value) })}
            />
          </label>
        </div>
      </section>
    </main>
  );
}

function StatusCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border p-3">
      <div className="text-xs text-gray-500">{label}</div>
      <div className="font-bold">{value}</div>
    </div>
  );
}

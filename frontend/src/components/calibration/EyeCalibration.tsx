"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { db } from "@/lib/db";
import { useEyeStore } from "@/lib/store";
import { createFaceTracker, closeFaceTracker, processFaceTrackingResult } from "@/lib/eye-tracking";
import { buildAffineMap, validateCalibrationSamples } from "@/lib/calibration-mapping";
import { saveCalibration, saveGazeSettings } from "@/lib/api-client";
import type { CalibrationProfile, CalibrationSample } from "@/types";

const STAGES = ["Camera", "Face & eyes", "Head & gaze", "9-point calibration", "Grid test", "Complete"];

export function EyeCalibration() {
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animationRef = useRef<number | null>(null);
  const gridTestRef = useRef<HTMLDivElement>(null);
  const [authorized, setAuthorized] = useState(false);
  const [stage, setStage] = useState(0);
  const [status, setStatus] = useState("Camera permission has not been requested.");
  const [cameraState, setCameraState] = useState<"waiting" | "starting" | "ready" | "error">("waiting");
  const [faceVisible, setFaceVisible] = useState(false);
  const [irisVisible, setIrisVisible] = useState(false);
  const [confidence, setConfidence] = useState(0);
  const [activeTarget, setActiveTarget] = useState(0);
  const [completedTargets, setCompletedTargets] = useState<number[]>([]);
  const [gridTestSelected, setGridTestSelected] = useState(false);
  const [gridHighlight, setGridHighlight] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const samplesRef = useRef<CalibrationSample[]>([]);
  const { settings, setSettings, setTrackingStatus, setGaze } = useEyeStore();

  useEffect(() => {
    const started = sessionStorage.getItem("taptalk_calibration_started") === "true";
    if (!started) {
      router.replace("/eye-gaze");
      return;
    }
    setAuthorized(true);
  }, [router]);

  useEffect(() => {
    if (stage !== 5) return;
    const timer = window.setTimeout(() => {
      router.replace("/eye-gaze/live");
    }, 1800);
    return () => window.clearTimeout(timer);
  }, [stage, router]);

  useEffect(() => {
    if (stage !== 4) return;
    const interval = window.setInterval(mapGridHighlight, 100);
    return () => window.clearInterval(interval);
  }, [stage]);

  useEffect(() => () => stopCamera(), []);

  function stopCamera() {
    if (animationRef.current) cancelAnimationFrame(animationRef.current);
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    closeFaceTracker();
  }

  async function startCamera() {
    setError(null);
    setCameraState("starting");
    setStatus("Requesting camera permission…");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      if (!videoRef.current) throw new Error("Camera preview is unavailable.");
      videoRef.current.srcObject = stream;
      await videoRef.current.play();
      setCameraState("ready");
      setStatus("Camera ready. Center your face and keep your eyes visible.");

      const tracker = await createFaceTracker();
      let cancelled = false;
      const track = () => {
        if (cancelled || !videoRef.current) return;
        if (videoRef.current.readyState >= 2) {
          const frame = tracker.detectForVideo(videoRef.current, performance.now());
          const result = processFaceTrackingResult(videoRef.current, frame);
          if (result) {
            setFaceVisible(result.faceVisible);
            setIrisVisible(result.irisVisible);
            setConfidence(result.gaze.confidence);
            setTrackingStatus("tracking");
            setGaze(result.gaze);
          } else {
            setFaceVisible(false);
            setIrisVisible(false);
            setConfidence(0);
            setTrackingStatus("lost");
            setGaze(null);
          }
        }
        animationRef.current = requestAnimationFrame(track);
      };
      track();
      streamRef.current.getVideoTracks()[0]?.addEventListener("ended", () => {
        cancelled = true;
        setCameraState("error");
        setError("The camera stopped unexpectedly. Retry or exit calibration.");
      });
    } catch (caught) {
      setCameraState("error");
      setTrackingStatus("lost");
      setError(caught instanceof Error ? `Camera error: ${caught.message}` : "Camera permission was not granted.");
      setStatus("Camera initialization failed.");
    }
  }

  function collectTarget() {
    const gaze = useEyeStore.getState().gaze;
    if (!gaze || confidence < 0.55) {
      setStatus("No stable eye measurement. Keep looking at the active target and retry.");
      return;
    }
    const rect = document.querySelector(`[data-calibration-target="${activeTarget}"]`)?.getBoundingClientRect();
    if (!rect) {
      setError("The calibration target is not visible. Adjust the window size and retry.");
      return;
    }
    const sample: CalibrationSample = {
      targetX: (rect.left + rect.width / 2) / window.innerWidth,
      targetY: (rect.top + rect.height / 2) / window.innerHeight,
      gazeX: gaze.normalizedX ?? 0,
      gazeY: gaze.normalizedY ?? 0,
      confidence,
      timestamp: Date.now(),
    };
    samplesRef.current = [...samplesRef.current.filter((item) => item.targetX !== sample.targetX || item.targetY !== sample.targetY), sample];
    setCompletedTargets((items) => [...new Set([...items, activeTarget])]);
    if (activeTarget < 8) {
      setActiveTarget((value) => value + 1);
      setStatus(`Observation ${activeTarget + 1} of 9 recorded. Look at the next target.`);
    } else {
      setStatus("Nine observations recorded. Proceed to communication-grid testing.");
    }
  }

  function mapGridHighlight() {
    const gaze = useEyeStore.getState().gaze;
    if (!gaze || !gridTestRef.current) return;
    const rect = gridTestRef.current.getBoundingClientRect();
    const x = (gaze.normalizedX ?? 0) * window.innerWidth;
    const y = (gaze.normalizedY ?? 0) * window.innerHeight;
    if (x < rect.left || x > rect.right || y < rect.top || y > rect.bottom) {
      setGridHighlight(null);
      return;
    }
    const col = Math.min(2, Math.floor(((x - rect.left) / rect.width) * 3));
    const row = Math.min(2, Math.floor(((y - rect.top) / rect.height) * 3));
    setGridHighlight(row * 3 + col);
  }

  async function completeCalibration() {
    if (!gridTestSelected) {
      setError("Complete the 3×3 grid test before finishing.");
      return;
    }
    const result = validateCalibrationSamples(samplesRef.current);
    if (!result.valid) {
      setError(result.reason);
      setStage(3);
      setActiveTarget(0);
      setCompletedTargets([]);
      samplesRef.current = [];
      setGridTestSelected(false);
      return;
    }
    const affine = buildAffineMap(samplesRef.current);
    if (!affine) {
      setError("A stable gaze mapping could not be calculated. Retry calibration.");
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
      validationScore: result.score,
      confirmSelections: settings.confirmSelections,
      affine,
    };
    await db.calibrationProfiles.put(profile);
    await db.gazeSettings.put({ id: 1, ...settings });
    try {
      await saveCalibration(profile);
      await saveGazeSettings(settings);
    } catch {
      // IndexedDB remains authoritative for offline operation.
    }
    sessionStorage.removeItem("taptalk_calibration_started");
    setStage(5);
  }

  function cancelCalibration() {
    stopCamera();
    sessionStorage.removeItem("taptalk_calibration_started");
    const returnPath = sessionStorage.getItem("taptalk_calibration_return");
    sessionStorage.removeItem("taptalk_calibration_return");
    router.replace(returnPath === "/eye-gaze/live" ? "/eye-gaze" : "/eye-gaze");
  }

  if (!authorized) return null;

  return (
    <main className="min-h-screen bg-slate-50 p-4 md:p-8">
      <div className="mx-auto max-w-6xl">
        <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm font-bold text-blue-700">TapTalk Eye-Gaze Setup</p>
            <h1 className="text-3xl font-bold text-slate-900">Personalized eye calibration</h1>
          </div>
          <button className="rounded-lg border border-slate-300 bg-white px-4 py-2 font-semibold text-slate-700" onClick={cancelCalibration}>
            ← Back to Eye-Gaze
          </button>
        </div>

        <nav className="mb-6 grid grid-cols-2 gap-2 md:grid-cols-6" aria-label="Calibration progress">
          {STAGES.map((name, index) => (
            <div key={name} className={`rounded-xl border p-3 text-sm ${index === stage ? "border-blue-600 bg-blue-50 text-blue-900" : index < stage ? "border-green-300 bg-green-50 text-green-800" : "border-slate-200 bg-white text-slate-500"}`}>
              <div className="font-bold">{index + 1}. {name}</div>
              <div>{index < stage ? "Complete" : index === stage ? "Current" : "Pending"}</div>
            </div>
          ))}
        </nav>

        {error && (
          <div className="mb-4 rounded-xl border border-red-300 bg-red-50 p-4 text-red-900" role="alert">
            <strong>Calibration needs attention:</strong> {error}
          </div>
        )}

        <section className="grid gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
          <aside className="rounded-2xl border border-slate-200 bg-white p-4">
            <video ref={videoRef} muted playsInline className="aspect-video w-full rounded-xl bg-slate-950 object-cover" />
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Diagnostic label="Camera" value={cameraState === "ready" ? "Ready" : cameraState === "error" ? "Error" : "Waiting"} />
              <Diagnostic label="Face" value={faceVisible ? "Detected" : "Not detected"} />
              <Diagnostic label="Eyes" value={irisVisible ? "Detected" : "Not detected"} />
              <Diagnostic label="Confidence" value={confidence ? `${Math.round(confidence * 100)}%` : "Unavailable"} />
            </div>
            {cameraState !== "ready" && (
              <button className="mt-4 w-full rounded-xl bg-blue-600 px-4 py-3 font-bold text-white" onClick={startCamera}>
                {cameraState === "error" ? "Retry Camera" : "Start Camera"}
              </button>
            )}
          </aside>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 md:p-6">
            <h2 className="text-xl font-bold text-slate-900">{STAGES[stage]}</h2>
            <p className="mt-2 text-slate-700" aria-live="polite">{status}</p>

            {stage === 0 && (
              <div className="mt-6">
                <p>Camera access begins only when you start setup.</p>
                <button className="mt-4 rounded-xl border-2 border-slate-300 px-4 py-3 font-bold" onClick={() => setStage(1)}>Continue when ready</button>
              </div>
            )}
            {stage === 1 && (
              <div className="mt-6 space-y-3">
                <p>Use stable lighting and keep both eyes visible. If the face or eyes are not detected, move closer or retry the camera.</p>
                <button className="rounded-xl bg-blue-600 px-5 py-3 font-bold text-white disabled:opacity-50" disabled={!faceVisible || !irisVisible} onClick={() => { setStage(2); setStatus("Move your head gently and observe gaze movement."); }}>
                  Continue to head and gaze
                </button>
              </div>
            )}
            {stage === 2 && (
              <button className="mt-6 rounded-xl bg-blue-600 px-5 py-3 font-bold text-white" onClick={() => { setStage(3); setStatus("Look at each numbered target and record a stable observation."); }}>
                Start 9-point calibration
              </button>
            )}
            {stage === 3 && (
              <div className="mt-4">
                <div className="grid aspect-[4/3] max-h-[520px] grid-cols-3 grid-rows-3 overflow-hidden rounded-2xl border-4 border-slate-300 bg-slate-100" aria-label="Nine-point calibration grid">
                  {Array.from({ length: 9 }, (_, index) => (
                    <div key={index} className="relative border border-slate-300">
                      {completedTargets.includes(index) && <span className="absolute right-3 top-3 h-5 w-5 rounded-full bg-green-600 text-center text-xs leading-5 text-white">✓</span>}
                      {index === activeTarget && (
                        <span
                          data-calibration-target={index}
                          className="absolute left-1/2 top-1/2 h-16 w-16 -translate-x-1/2 -translate-y-1/2 rounded-full border-8 border-blue-600 bg-white shadow-[0_0_0_8px_rgba(37,99,235,.18)]"
                          aria-label={`Active calibration target ${index + 1}`}
                        >
                          <span className="absolute left-1/2 top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-blue-900" />
                        </span>
                      )}
                      {!completedTargets.includes(index) && index !== activeTarget && (
                        <span data-calibration-target={index} className="absolute left-1/2 top-1/2 h-8 w-8 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-slate-400 bg-white" />
                      )}
                      {completedTargets.includes(index) && (
                        <span data-calibration-target={index} className="absolute left-1/2 top-1/2 h-8 w-8 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-green-500 bg-white" />
                      )}
                    </div>
                  ))}
                </div>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <span className="font-bold text-slate-700">Target {activeTarget + 1} of 9 · {completedTargets.length} completed</span>
                  <div className="flex gap-2">
                    {completedTargets.length === 9 && (
                      <button className="rounded-xl border-2 border-green-600 px-4 py-3 font-bold text-green-800" onClick={() => { setStage(4); setStatus("Look at a grid cell; then confirm the highlighted test selection."); }}>Test Communication Grid</button>
                    )}
                    <button className="rounded-xl bg-blue-600 px-5 py-3 font-bold text-white" onClick={collectTarget}>Record This Target</button>
                  </div>
                </div>
              </div>
            )}
            {stage === 4 && (
              <div className="mt-4">
                <div ref={gridTestRef} className="grid aspect-[4/3] grid-cols-3 grid-rows-3 overflow-hidden rounded-2xl border-4 border-slate-300" onMouseMove={mapGridHighlight}>
                  {["Yes", "No", "Help", "Water", "Food", "Pain", "Medicine", "Home", "Hospital"].map((label, index) => (
                    <button
                      key={label}
                      className={`border border-slate-300 text-lg font-bold ${gridHighlight === index ? "bg-blue-100 text-blue-900" : "bg-white text-slate-800"}`}
                      onClick={() => { setGridTestSelected(true); setStatus(`Grid test selected: ${label}.`); }}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <button className="mt-4 w-full rounded-xl bg-green-700 px-5 py-3 font-bold text-white disabled:opacity-50" disabled={!gridTestSelected} onClick={completeCalibration}>
                  Complete and Verify Calibration
                </button>
              </div>
            )}
            {stage === 5 && (
              <div className="mt-8 rounded-2xl border-2 border-green-300 bg-green-50 p-8 text-center">
                <div className="text-4xl">✓</div>
                <h3 className="mt-2 text-2xl font-bold text-green-900">Calibration completed</h3>
                <p className="mt-2 text-green-800">Opening the live eye-gaze communicator…</p>
              </div>
            )}

            {stage !== 5 && (
              <div className="mt-6 flex flex-wrap gap-2 border-t pt-4">
                <button className="rounded-lg border px-4 py-2" onClick={() => { setError(null); setActiveTarget(0); setCompletedTargets([]); samplesRef.current = []; setStage(3); }}>
                  Retry Calibration
                </button>
                <button className="rounded-lg border px-4 py-2" onClick={cancelCalibration}>Cancel and Use Touch / Mouse</button>
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}

function Diagnostic({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-slate-200 p-2">
      <div className="text-xs text-slate-500">{label}</div>
      <div className="font-bold text-slate-900">{value}</div>
    </div>
  );
}

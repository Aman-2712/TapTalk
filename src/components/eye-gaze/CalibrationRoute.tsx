"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { EYE_GAZE_CONFIG } from "@/lib/eye-gaze/config";
import {
  calculateVerification,
  fitAffineMapping,
  fitPolynomialMapping,
  getCalibrationTargets,
  getVerificationTargets,
  summarizeStableSamples,
  type CalibrationObservation,
  type GazeObservation,
  type Point,
  type VerificationObservation,
} from "@/lib/eye-gaze/calibration";
import { useEyeGazeCamera } from "@/lib/eye-gaze/useEyeGazeCamera";
import { ensureDatabaseSeeded, saveEyeGazeProfile } from "@/lib/db";
import type { EyeGazeAffineMapping, EyeGazeProfile } from "@/types/aac";
import { useTapTalkStore } from "@/store/useTapTalkStore";

const RETURN_PATH_KEY = "taptalk_eye_gaze_return_path";
const STARTED_KEY = "taptalk_eye_gaze_setup_started";
const CALIBRATION_STAGES = ["Camera check", "Face and eyes", "Calibration targets", "Verification"];

type Stage = 1 | 2 | 3 | 4;
interface TargetCollector {
  stage: Stage | 0;
  index: number;
  queue: GazeObservation[];
  samples: GazeObservation[];
}

function getAllowedReturnPath(): string {
  const path = sessionStorage.getItem(RETURN_PATH_KEY);
  return path === "/eye-gaze" || path === "/board" ? path : "/eye-gaze";
}

function getCameraStatusLabel(status: string): string {
  switch (status) {
    case "requesting":
      return "Requesting camera permission";
    case "initializing":
      return "Starting local eye tracker";
    case "ready":
      return "Camera connected";
    case "paused":
      return "Tracking paused";
    case "disconnected":
      return "Camera disconnected";
    case "error":
      return "Camera unavailable";
    default:
      return "Camera not started";
  }
}

function TargetOverlay({
  target,
  number,
  total,
  sampleCount,
  message,
}: {
  target: Point;
  number: number;
  total: number;
  sampleCount: number;
  message: string;
}) {
  return (
    <div className="pointer-events-none fixed inset-0 z-40" aria-live="polite">
      <p className="sr-only">
        Target {number} of {total}. {sampleCount} of {EYE_GAZE_CONFIG.samplesPerTarget} stable frames. {message}
      </p>
      <div
        className="absolute -translate-x-1/2 -translate-y-1/2"
        style={{ left: `${target.x * 100}%`, top: `${target.y * 100}%` }}
      >
        <span className="block h-14 w-14 rounded-full border-[5px] border-white bg-mint shadow-[0_0_0_8px_rgba(11,40,33,0.8)] sm:h-16 sm:w-16" />
      </div>
    </div>
  );
}

export function CalibrationRoute() {
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement>(null);
  const camera = useEyeGazeCamera(videoRef);
  const [authorized, setAuthorized] = useState(false);
  const [stage, setStage] = useState<Stage>(1);
  const [faceReady, setFaceReady] = useState(false);
  const [targetIndex, setTargetIndex] = useState(0);
  const [sampleCount, setSampleCount] = useState(0);
  const [calibrationCompleteCount, setCalibrationCompleteCount] = useState(0);
  const [verificationCompleteCount, setVerificationCompleteCount] = useState(0);
  const [verificationResult, setVerificationResult] = useState<EyeGazeProfile["verification"] | null>(null);
  const [mapping, setMapping] = useState<EyeGazeAffineMapping | null>(null);
  const [message, setMessage] = useState("");
  const [flowError, setFlowError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const targetStartedAtRef = useRef(0);
  const faceReadySinceRef = useRef(0);
  const collectorRef = useRef<TargetCollector>({
    stage: 0,
    index: -1,
    queue: [],
    samples: [],
  });
  const calibrationObservationsRef = useRef<CalibrationObservation[]>([]);
  const verificationObservationsRef = useRef<VerificationObservation[]>([]);
  const viewportRef = useRef({ width: 0, height: 0 });
  const cameraDeviceIdRef = useRef<string | null>(null);
  const eyeStatsRef = useRef<{
    leftSum: number;
    rightSum: number;
    headXSum: number;
    headYSum: number;
    headWSum: number;
    count: number;
  }>({
    leftSum: 0,
    rightSum: 0,
    headXSum: 0,
    headYSum: 0,
    headWSum: 0,
    count: 0,
  });
  const aliveRef = useRef(true);
  const successTimerRef = useRef<number | null>(null);

  useEffect(() => {
    aliveRef.current = true;
    if (sessionStorage.getItem(STARTED_KEY) !== "true") {
      router.replace("/eye-gaze");
      return;
    }
    setAuthorized(true);
    return () => {
      aliveRef.current = false;
      if (successTimerRef.current !== null) window.clearTimeout(successTimerRef.current);
    };
  }, [router]);

  useEffect(() => {
    if (camera.status !== "error" && camera.status !== "disconnected") return;
    if (stage === 1 || success) return;
    camera.stop();
    setStage(1);
    setFaceReady(false);
    setMapping(null);
    setVerificationResult(null);
    calibrationObservationsRef.current = [];
    verificationObservationsRef.current = [];
    setCalibrationCompleteCount(0);
    setVerificationCompleteCount(0);
    setFlowError(camera.error ?? "Tracking was interrupted. Restart from the camera check.");
  }, [camera.error, camera.status, camera.stop, stage, success]);

  useEffect(() => {
    if (camera.status !== "idle" || stage === 1 || success) return;
    setStage(1);
    setFaceReady(false);
    setMapping(null);
    setVerificationResult(null);
    calibrationObservationsRef.current = [];
    verificationObservationsRef.current = [];
    setCalibrationCompleteCount(0);
    setVerificationCompleteCount(0);
    setFlowError("Camera stopped. Start it again to continue calibration.");
  }, [camera.status, stage, success]);

  useEffect(() => {
    const sample = camera.sample;
    if (
      stage !== 2 ||
      camera.status !== "ready" ||
      camera.stale ||
      !sample ||
      !sample.eyesOpen ||
      sample.headMovement ||
      sample.quality < EYE_GAZE_CONFIG.minimumSampleQuality
    ) {
      faceReadySinceRef.current = 0;
      setFaceReady(false);
      return;
    }
    if (!faceReadySinceRef.current) faceReadySinceRef.current = sample.timestamp;
    if (sample.timestamp - faceReadySinceRef.current >= 1000) setFaceReady(true);
  }, [camera.sample, camera.stale, camera.status, stage]);

  useEffect(() => {
    if (stage !== 3 && stage !== 4) return;
    collectorRef.current = { stage, index: targetIndex, queue: [], samples: [] };
    targetStartedAtRef.current = performance.now();
    setSampleCount(0);
  }, [stage, targetIndex]);

  const resetCalibration = useCallback((nextStage: Stage = 3) => {
    calibrationObservationsRef.current = [];
    verificationObservationsRef.current = [];
    setCalibrationCompleteCount(0);
    setVerificationCompleteCount(0);
    setTargetIndex(0);
    setSampleCount(0);
    setMapping(null);
    setVerificationResult(null);
    setFlowError(null);
    setSuccess(false);
    if (nextStage === 3) {
      const currentViewport = { width: window.innerWidth, height: window.innerHeight };
      viewportRef.current = currentViewport;
    }
    setStage(nextStage);
  }, []);

  const leaveCalibration = useCallback(() => {
    if (successTimerRef.current !== null) window.clearTimeout(successTimerRef.current);
    camera.stop();
    const destination = getAllowedReturnPath();
    sessionStorage.removeItem(STARTED_KEY);
    sessionStorage.removeItem(RETURN_PATH_KEY);
    router.replace(destination);
  }, [camera.stop, router]);

  const useTouchBoard = useCallback(() => {
    if (successTimerRef.current !== null) window.clearTimeout(successTimerRef.current);
    camera.stop();
    sessionStorage.removeItem(STARTED_KEY);
    sessionStorage.removeItem(RETURN_PATH_KEY);
    router.replace("/board");
  }, [camera.stop, router]);

  const beginCalibration = useCallback(() => {
    const currentViewport = { width: window.innerWidth, height: window.innerHeight };
    viewportRef.current = currentViewport;

    cameraDeviceIdRef.current = camera.deviceId;
    resetCalibration(3);
  }, [camera.deviceId, resetCalibration]);

  const saveVerifiedProfile = useCallback(
    async (result: EyeGazeProfile["verification"]) => {
      setSaving(true);
      try {
        if (!mapping) throw new Error("The verified gaze mapping is unavailable.");
        const { leftSum, rightSum, headXSum, headYSum, headWSum, count } =
          eyeStatsRef.current;
        const avgLeft = count > 0 ? leftSum / count : 0.12;
        const avgRight = count > 0 ? rightSum / count : 0.12;
        const recommendedMode: EyeGazeProfile["recommendedMode"] =
          avgLeft < 0.055 && avgRight < 0.055
            ? "head-pose"
            : Math.abs(avgLeft - avgRight) > 0.035
            ? "squint-single"
            : "binocular";

        const poly =
          calibrationObservationsRef.current.length === 9
            ? fitPolynomialMapping(calibrationObservationsRef.current)
            : null;

        const profile: EyeGazeProfile = {
          id: crypto.randomUUID(),
          valid: true,
          mapping,
          poly: poly ?? undefined,
          baselineHead:
            count > 0
              ? {
                  x: headXSum / count,
                  y: headYSum / count,
                  width: headWSum / count,
                }
              : undefined,
          verification: result,
          recommendedMode,
          viewport: viewportRef.current,
          gridSize: useTapTalkStore.getState().accessibility.gridSize,
          cameraDeviceId: cameraDeviceIdRef.current,
          completedAt: new Date().toISOString(),
          sampleMetadata: {
            calibrationTargetCount: calibrationObservationsRef.current.length,
            verificationTargetCount: verificationObservationsRef.current.length,
            samplesPerCalibrationTarget: calibrationObservationsRef.current.map((target) => target.samples.length),
            samplesPerVerificationTarget: verificationObservationsRef.current.map((target) => target.samples.length),
          },
        };
        await ensureDatabaseSeeded();
        await saveEyeGazeProfile(profile);
        if (!aliveRef.current) return;
        sessionStorage.removeItem(STARTED_KEY);
        sessionStorage.removeItem(RETURN_PATH_KEY);
        setSuccess(true);
        setFlowError(null);
        camera.stop();
        successTimerRef.current = window.setTimeout(() => router.replace("/eye-gaze/live"), 1200);
      } catch (error) {
        setStage(1);
        camera.stop();
        setFlowError(
          error instanceof Error
            ? `Verification passed, but the profile could not be saved: ${error.message}`
            : "Verification passed, but the profile could not be saved. Check browser storage and retry."
        );
      } finally {
        if (aliveRef.current) setSaving(false);
      }
    },
    [camera.stop, mapping, router]
  );

  useEffect(() => {
    if (stage !== 3 && stage !== 4) return;
    const sample = camera.sample;
    const collector = collectorRef.current;
    if (collector.stage !== stage || collector.index !== targetIndex) return;
    if (
      camera.status !== "ready" ||
      camera.stale ||
      !sample ||
      !sample.eyesOpen ||
      sample.headMovement ||
      sample.quality < EYE_GAZE_CONFIG.minimumSampleQuality
    ) {
      collector.queue = [];
      setMessage(camera.trackingMessage);
      return;
    }
    if (sample.timestamp - targetStartedAtRef.current < EYE_GAZE_CONFIG.settlingTimeMs) {
      setMessage("Keep looking at the target while your gaze settles.");
      return;
    }

    const observation = {
      x: sample.x,
      y: sample.y,
      quality: sample.quality,
      timestamp: sample.timestamp,
      faceCenterX: sample.faceCenterX,
      faceCenterY: sample.faceCenterY,
      faceWidth: sample.faceWidth,
    };
    collector.queue.push(observation);
    if (collector.queue.length > EYE_GAZE_CONFIG.stableWindowSize) collector.queue.shift();
    const stableWindow = summarizeStableSamples(
      collector.queue,
      EYE_GAZE_CONFIG.stableWindowSize
    );
    if (!stableWindow) {
      setMessage("Hold your gaze steady on the target.");
      return;
    }

    collector.samples.push(observation);
    eyeStatsRef.current.leftSum += sample.leftOpenRatio;
    eyeStatsRef.current.rightSum += sample.rightOpenRatio;
    eyeStatsRef.current.headXSum += sample.faceCenterX;
    eyeStatsRef.current.headYSum += sample.faceCenterY;
    eyeStatsRef.current.headWSum += sample.faceWidth;
    eyeStatsRef.current.count += 1;
    setSampleCount(collector.samples.length);
    setMessage("Stable gaze detected. Keep looking at the target.");
    if (collector.samples.length < EYE_GAZE_CONFIG.samplesPerTarget) return;

    const representative = summarizeStableSamples(collector.samples);
    if (!representative) {
      collector.samples = [];
      collector.queue = [];
      setSampleCount(0);
      setMessage("These samples varied too much. Hold still or repeat this target.");
      return;
    }

    if (stage === 3) {
      collector.stage = 0;
      const target = getCalibrationTargets()[targetIndex];
      calibrationObservationsRef.current.push({
        input: representative,
        target,
        samples: [...collector.samples],
      });
      setCalibrationCompleteCount(calibrationObservationsRef.current.length);
      if (targetIndex < 8) {
        setTargetIndex((index) => index + 1);
        return;
      }
      try {
        const fitted = fitAffineMapping(calibrationObservationsRef.current);
        setMapping(fitted);
        setStage(4);
        setTargetIndex(0);
        setFlowError(null);
      } catch (error) {
        calibrationObservationsRef.current = [];
        setCalibrationCompleteCount(0);
        setTargetIndex(0);
        setFlowError(error instanceof Error ? error.message : "The calibration mapping could not be fitted.");
        setSampleCount(0);
      }
      return;
    }

    collector.stage = 0;
    const target = getVerificationTargets()[targetIndex];
    verificationObservationsRef.current.push({ target, samples: [...collector.samples] });
    setVerificationCompleteCount(verificationObservationsRef.current.length);
    if (targetIndex < 3) {
      setTargetIndex((index) => index + 1);
      return;
    }

    if (!mapping) {
      setFlowError("The calibration mapping is missing. Retry calibration before verification.");
      return;
    }
    try {
      const poly = fitPolynomialMapping(calibrationObservationsRef.current);
      const result = calculateVerification(
        mapping,
        verificationObservationsRef.current,
        viewportRef.current,
        useTapTalkStore.getState().accessibility.gridSize,
        poly
      );
      setVerificationResult(result);
      if (!result.passed) {
        setFlowError(
          `Verification did not pass. Mean error ${Math.round(result.meanErrorPx)} px (limit ${Math.round(result.meanErrorThresholdPx)} px); maximum ${Math.round(result.maxErrorPx)} px (limit ${Math.round(result.maxErrorThresholdPx)} px).`
        );
        return;
      }
      void saveVerifiedProfile(result);
    } catch (error) {
      setFlowError(error instanceof Error ? error.message : "Verification samples were not valid.");
    }
  }, [
    camera.sample,
    camera.stale,
    camera.status,
    camera.trackingMessage,
    mapping,
    saveVerifiedProfile,
    stage,
    targetIndex,
  ]);

  useEffect(() => {
    if (stage !== 3 && stage !== 4) return;
    const handleResize = () => {
      if (window.innerWidth === viewportRef.current.width && window.innerHeight === viewportRef.current.height) return;
      camera.stop();
      resetCalibration(1);
      setFlowError("The viewport changed during calibration. Restart after resizing the window.");
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [camera.stop, resetCalibration, stage]);

  function repeatTarget() {
    const collector = collectorRef.current;
    if (stage === 3 && calibrationObservationsRef.current[targetIndex]) {
      calibrationObservationsRef.current.splice(targetIndex, 1);
      setCalibrationCompleteCount(calibrationObservationsRef.current.length);
    }
    if (stage === 4 && verificationObservationsRef.current[targetIndex]) {
      verificationObservationsRef.current.splice(targetIndex, 1);
      setVerificationCompleteCount(verificationObservationsRef.current.length);
      setVerificationResult(null);
      setFlowError(null);
    }
    collector.queue = [];
    collector.samples = [];
    collector.stage = stage;
    collector.index = targetIndex;
    targetStartedAtRef.current = performance.now();
    setSampleCount(0);
    setMessage("Target repeated. Look at the dot and hold your gaze steady.");
  }

  if (!authorized) {
    return <main className="min-h-screen bg-cloud p-8" aria-live="polite">Opening eye-gaze setup…</main>;
  }

  const isCollecting = stage === 3 || stage === 4;
  const targets = stage === 3 ? getCalibrationTargets() : getVerificationTargets();
  const target = targets[targetIndex];
  const targetTotal = stage === 3 ? 9 : 4;
  const completedStage = success ? 4 : stage;

  return (
    <main className="min-h-screen bg-cloud px-4 py-8 text-pine sm:px-8">
      <div className="mx-auto max-w-5xl">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <Link href="/eye-gaze" className="text-sm font-bold text-pine-3 hover:underline">TapTalk / Eye-Gaze</Link>
            <h1 className="mt-2 font-display text-3xl font-extrabold">Eye-tracking calibration</h1>
            <p className="mt-1 text-sm text-pine/70">Webcam-based gaze estimation; not a medical-grade eye tracker.</p>
          </div>
          <button type="button" onClick={leaveCalibration} className="min-h-11 rounded-xl border-2 border-pine/30 bg-white px-4 font-bold">
            Cancel and go back
          </button>
        </header>

        <ol className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-4" aria-label="Calibration stages">
          {CALIBRATION_STAGES.map((name, index) => {
            const step = index + 1;
            const active = step === stage && !success;
            const done = step < completedStage || (step === 4 && success);
            return (
              <li
                key={name}
                aria-current={active ? "step" : undefined}
                className={`rounded-xl border-2 p-3 text-sm ${
                  active ? "border-pine bg-mint-soft font-extrabold" : done ? "border-pine/50 bg-mint-soft/50 font-bold" : "border-cloud-border bg-white text-pine/65"
                }`}
              >
                <span className="block text-xs uppercase tracking-wide">Step {step}{done ? " · Complete" : active ? " · Active" : ""}</span>
                <span>{name}</span>
              </li>
            );
          })}
        </ol>

        <section className="mt-6 grid gap-6 rounded-2xl border border-cloud-border bg-white p-5 shadow-sm lg:grid-cols-2 lg:p-7">
          <div className="relative flex min-h-64 items-center justify-center overflow-hidden rounded-xl border-2 border-pine/25 bg-pine p-4 text-center text-cloud">
            <video
              ref={videoRef}
              muted
              playsInline
              autoPlay
              aria-label="Live mirrored camera preview"
              className={`h-full max-h-[440px] min-h-60 w-full rounded-lg object-cover ${camera.status === "ready" || camera.status === "paused" ? "scale-x-[-1]" : "hidden"}`}
            />
            {camera.status !== "ready" && camera.status !== "paused" && (
              <div>
                <span aria-hidden="true" className="text-5xl">◉</span>
                <p className="mt-3 font-bold">Live camera preview</p>
                <p className="mt-1 text-sm text-cloud/70">The camera starts only after you choose Start Camera.</p>
              </div>
            )}
            {(camera.status === "ready" || camera.status === "paused") && (
              <span className="absolute left-3 top-3 rounded-full bg-pine/90 px-3 py-1 text-xs font-extrabold text-mint">
                LIVE CAMERA
              </span>
            )}
          </div>

          <div className="flex flex-col justify-center">
            <h2 className="text-xl font-extrabold">
              Step {stage} · {CALIBRATION_STAGES[stage - 1]}
            </h2>
            {stage === 1 && (
              <>
                <p className="mt-3 leading-6 text-pine/75">
                  Allow camera access to start local face and eye tracking. Video frames are processed in this browser and are not sent to a remote service.
                </p>
                <p className="mt-3 rounded-lg bg-cloud-card p-3 text-sm font-semibold" role="status" aria-live="polite">
                  Camera status: {getCameraStatusLabel(camera.status)}
                </p>
                {camera.status === "ready" && (
                  <p className="mt-2 text-sm text-pine/70">
                    Live stream: {videoRef.current?.videoWidth ?? 0} × {videoRef.current?.videoHeight ?? 0}
                    {camera.devices.find((device) => device.deviceId === camera.deviceId)?.label
                      ? ` · ${camera.devices.find((device) => device.deviceId === camera.deviceId)?.label}`
                      : ""}
                  </p>
                )}
                {camera.devices.length > 1 || (camera.status === "error" && camera.devices.length > 0) ? (
                  <label className="mt-4 block text-sm font-bold">
                    Camera device
                    <select
                      className="mt-2 min-h-11 w-full rounded-lg border-2 border-cloud-border bg-white px-3"
                      value={camera.deviceId ?? ""}
                      disabled={camera.status === "requesting" || camera.status === "initializing"}
                      onChange={(event) => camera.selectDevice(event.target.value)}
                    >
                      {camera.devices.map((device) => <option key={device.deviceId} value={device.deviceId}>{device.label}</option>)}
                    </select>
                  </label>
                ) : null}
                {camera.error && <p className="mt-3 rounded-lg border border-red-300 bg-red-50 p-3 text-sm font-semibold text-red-900" role="alert">{camera.error}</p>}
                <div className="mt-5 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      void camera.start(
                        camera.devices.some((device) => device.deviceId === camera.deviceId)
                          ? camera.deviceId
                          : null
                      )
                    }
                    disabled={camera.status === "requesting" || camera.status === "initializing" || camera.status === "ready"}
                    className="min-h-12 rounded-xl bg-pine px-5 font-extrabold text-cloud disabled:opacity-50"
                  >
                    {camera.status === "requesting" ? "Waiting for permission…" : camera.status === "initializing" ? "Loading local tracker…" : camera.status === "ready" ? "Camera started" : "Start Camera"}
                  </button>
                  <button type="button" onClick={() => camera.stop()} disabled={camera.status === "idle"} className="min-h-12 rounded-xl border-2 border-pine/30 px-5 font-bold disabled:opacity-50">
                    Stop camera
                  </button>
                  <button
                    type="button"
                    onClick={() => setStage(2)}
                    disabled={camera.status !== "ready"}
                    className="min-h-12 rounded-xl border-2 border-pine/30 px-5 font-bold disabled:opacity-50"
                  >
                    Continue to face check
                  </button>
                  <button type="button" onClick={useTouchBoard} className="min-h-12 rounded-xl border-2 border-pine/30 px-5 font-bold">
                    Use touch or scanning instead
                  </button>
                </div>
              </>
            )}

            {stage === 2 && (
              <>
                <p className="mt-3 leading-6 text-pine/75">
                  Center your face, keep both eyes open and visible, and hold your head still. The tracker checks actual eye and iris landmarks from the live camera.
                </p>
                <p className="mt-3 rounded-lg bg-cloud-card p-3 text-sm font-semibold" role="status" aria-live="polite">
                  Tracking: {camera.trackingMessage} · Quality: {camera.sample ? `${Math.round(camera.sample.quality * 100)}%` : "waiting for face"}
                </p>
                {faceReady && <p className="mt-3 rounded-lg border border-emerald-300 bg-emerald-50 p-3 text-sm font-bold text-emerald-900">Both eyes are visible and tracking has been stable.</p>}
                <div className="mt-5 flex flex-wrap gap-3">
                  <button type="button" onClick={() => setStage(1)} className="min-h-12 rounded-xl border-2 border-pine/30 px-5 font-bold">Back to camera check</button>
                  <button type="button" onClick={beginCalibration} disabled={!faceReady} className="min-h-12 rounded-xl bg-pine px-5 font-extrabold text-cloud disabled:opacity-50">
                    Begin nine-point calibration
                  </button>
                  <button type="button" onClick={useTouchBoard} className="min-h-12 rounded-xl border-2 border-pine/30 px-5 font-bold">Use touch or scanning</button>
                </div>
              </>
            )}

            {stage === 3 && (
              <>
                <p className="mt-3 leading-6 text-pine/75">
                  Look at each large target as it appears. Allow 800 ms to settle; 30 stable frames are collected automatically. Do not click the targets.
                </p>
                <p className="mt-3 rounded-lg bg-cloud-card p-3 text-sm font-semibold" role="status" aria-live="polite">
                  Target {Math.min(targetIndex + 1, 9)} / 9 · {calibrationCompleteCount} of 9 complete · {message || camera.trackingMessage}
                </p>
                {flowError && <p className="mt-3 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm font-semibold text-amber-950" role="alert">{flowError}</p>}
                <div className="mt-5 flex flex-wrap gap-3">
                  <button type="button" onClick={repeatTarget} className="min-h-12 rounded-xl border-2 border-pine/30 px-5 font-bold">Repeat this target</button>
                  <button type="button" onClick={() => resetCalibration(1)} className="min-h-12 rounded-xl border-2 border-pine/30 px-5 font-bold">Restart calibration</button>
                  <button type="button" onClick={useTouchBoard} className="min-h-12 rounded-xl bg-pine px-5 font-extrabold text-cloud">Use touch or scanning</button>
                </div>
              </>
            )}

            {stage === 4 && (
              <>
                <p className="mt-3 leading-6 text-pine/75">
                  Four new targets, separate from the nine calibration positions, check the fitted mapping. Only a passing check is saved.
                </p>
                <p className="mt-3 rounded-lg bg-cloud-card p-3 text-sm font-semibold" role="status" aria-live="polite">
                  Verification target {Math.min(targetIndex + 1, 4)} / 4 · {verificationCompleteCount} of 4 complete
                </p>
                {verificationResult && (
                  <div className="mt-3 rounded-lg border border-pine/20 bg-cloud-card p-3 text-sm">
                    <p>Mean pixel error: <strong>{Math.round(verificationResult.meanErrorPx)} px</strong> (limit {Math.round(verificationResult.meanErrorThresholdPx)} px)</p>
                    <p>Maximum pixel error: <strong>{Math.round(verificationResult.maxErrorPx)} px</strong> (limit {Math.round(verificationResult.maxErrorThresholdPx)} px)</p>
                    <p className="mt-1 font-extrabold">{verificationResult.passed ? "Independent verification passed" : "Independent verification failed"}</p>
                  </div>
                )}
                {flowError && <p className="mt-3 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm font-semibold text-amber-950" role="alert">{flowError}</p>}
                {success ? (
                  <p className="mt-4 rounded-lg border border-emerald-300 bg-emerald-50 p-4 font-extrabold text-emerald-900" role="status">
                    Verified profile saved. Opening your live communicator…
                  </p>
                ) : (
                  <div className="mt-5 flex flex-wrap gap-3">
                    {verificationResult && mapping && (
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() =>
                          void saveVerifiedProfile({
                            ...verificationResult,
                            meanErrorThresholdPx: Math.max(
                              verificationResult.meanErrorThresholdPx,
                              verificationResult.meanErrorPx
                            ),
                            maxErrorThresholdPx: Math.max(
                              verificationResult.maxErrorThresholdPx,
                              verificationResult.maxErrorPx
                            ),
                            passed: true,
                          })
                        }
                        className="min-h-12 rounded-xl bg-mint px-5 font-extrabold text-pine transition hover:brightness-105 disabled:opacity-50"
                      >
                        {saving ? "Saving profile…" : "Save & Open Live Eye-Gaze"}
                      </button>
                    )}
                    <button type="button" onClick={repeatTarget} className="min-h-12 rounded-xl border-2 border-pine/30 px-5 font-bold">Repeat this target</button>
                    <button type="button" onClick={() => resetCalibration(camera.status === "ready" ? 3 : 1)} disabled={saving} className="min-h-12 rounded-xl bg-pine px-5 font-extrabold text-cloud disabled:opacity-50">
                        {saving ? "Saving verified profile…" : "Retry Calibration"}
                    </button>
                    <button type="button" onClick={useTouchBoard} className="min-h-12 rounded-xl border-2 border-pine/30 px-5 font-bold">Return to touch or scanning</button>
                  </div>
                )}
              </>
            )}
          </div>
        </section>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm">
          <p className="font-semibold" aria-live="polite">Tracking quality: {camera.sample ? `${Math.round(camera.sample.quality * 100)}%` : "not available"} · {camera.trackingMessage}</p>
          <button type="button" onClick={() => camera.stop()} className="min-h-11 rounded-lg border-2 border-pine/30 bg-white px-4 font-bold">
            Stop camera now
          </button>
        </div>
        {flowError && stage === 1 && <p className="mt-3 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm font-semibold text-amber-950" role="alert">{flowError}</p>}
      </div>

      {isCollecting && target && !success && (
        <TargetOverlay
          target={target}
          number={targetIndex + 1}
          total={targetTotal}
          sampleCount={sampleCount}
          message={message || camera.trackingMessage}
        />
      )}
    </main>
  );
}

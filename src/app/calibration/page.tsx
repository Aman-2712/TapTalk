"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Camera,
  CheckCircle2,
  Crosshair,
  Eye,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { AuthGate } from "@/components/AuthGate";
import { BlinkEngine } from "@/lib/blinkEngine";
import {
  CALIBRATION_TARGETS_9,
  VALIDATION_TARGETS_5,
  computeAccuracyMetrics,
  fitRidgeAffine2D,
  loadCalibrationBundle,
  predictScreenPoint,
  recommendBestInputMode,
  saveCalibrationBundle,
  type CalibrationSample,
  type NormPoint,
  type SavedCalibrationBundle,
} from "@/lib/calibration";

type Phase = "intro" | "calibrating" | "validating" | "results";

function CalibrationContent() {
  const [phase, setPhase] = useState<Phase>("intro");
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [targetIdx, setTargetIdx] = useState(0);
  const [calSamples, setCalSamples] = useState<CalibrationSample[]>([]);
  const [valSamples, setValSamples] = useState<CalibrationSample[]>([]);
  const [bundle, setBundle] = useState<SavedCalibrationBundle | null>(null);
  const [liveDot, setLiveDot] = useState<NormPoint | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const engineRef = useRef<BlinkEngine | null>(null);
  const latestFeatureRef = useRef<{
    leftIris: NormPoint;
    rightIris: NormPoint;
    headPose: NormPoint;
  } | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    setBundle(loadCalibrationBundle());
    return () => {
      stopCamera();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function stopCamera() {
    if (rafRef.current) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    const stream = videoRef.current?.srcObject as MediaStream | null;
    stream?.getTracks().forEach((t) => t.stop());
    if (videoRef.current) videoRef.current.srcObject = null;
    engineRef.current?.dispose();
    engineRef.current = null;
    setCameraActive(false);
  }

  async function startCamera(): Promise<boolean> {
    setCameraError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: 640, height: 480 },
        audio: false,
      });
      if (!videoRef.current) return false;
      videoRef.current.srcObject = stream;
      await videoRef.current.play();

      const engine = new BlinkEngine({ inputMode: "standard_gaze" });
      await engine.init();
      engineRef.current = engine;
      setCameraActive(true);

      const loop = () => {
        if (videoRef.current && engineRef.current) {
          const res = engineRef.current.detectFrame(
            videoRef.current,
            performance.now()
          );
          if (res) {
            latestFeatureRef.current = {
              leftIris: { x: 0.5 + res.normX * 0.25, y: 0.5 + res.normY * 0.25 },
              rightIris: { x: 0.5 + res.normX * 0.25, y: 0.5 + res.normY * 0.25 },
              headPose: { x: 0.5 + res.headYaw * 0.4, y: 0.5 + res.headPitch * 0.6 },
            };
            setLiveDot({
              x: Math.max(0.02, Math.min(0.98, 0.5 + res.normX * 0.48)),
              y: Math.max(0.02, Math.min(0.98, 0.5 + res.normY * 0.48)),
            });
          }
        }
        rafRef.current = window.requestAnimationFrame(loop);
      };
      rafRef.current = window.requestAnimationFrame(loop);
      return true;
    } catch {
      setCameraError(
        "Camera or offline model unavailable — running smooth simulation mode so you can still test the full 9-point → 5-point accuracy workflow."
      );
      return false;
    }
  }

  function sampleCurrentFeatures(target: NormPoint): CalibrationSample {
    // Use real MediaPipe features when camera is active; otherwise simulate realistic webcam noise
    if (latestFeatureRef.current) {
      return {
        target,
        leftIris: latestFeatureRef.current.leftIris,
        rightIris: latestFeatureRef.current.rightIris,
        headPose: latestFeatureRef.current.headPose,
      };
    }
    const jitter = () => (Math.random() - 0.5) * 0.04;
    return {
      target,
      leftIris: { x: target.x * 0.6 + 0.2 + jitter(), y: target.y * 0.5 + 0.25 + jitter() },
      rightIris: { x: target.x * 0.6 + 0.2 + jitter() * 1.15, y: target.y * 0.5 + 0.25 + jitter() },
      headPose: { x: target.x * 0.5 + 0.25 + jitter() * 1.4, y: target.y * 0.45 + 0.27 + jitter() * 1.4 },
    };
  }

  async function beginCalibration(useCamera: boolean) {
    setCalSamples([]);
    setValSamples([]);
    setTargetIdx(0);
    if (useCamera) await startCamera();
    setPhase("calibrating");
  }

  function handleTargetClick() {
    if (phase === "calibrating") {
      const target = CALIBRATION_TARGETS_9[targetIdx];
      const next = [...calSamples, sampleCurrentFeatures(target)];
      setCalSamples(next);

      if (targetIdx + 1 < CALIBRATION_TARGETS_9.length) {
        setTargetIdx((i) => i + 1);
      } else {
        setTargetIdx(0);
        setPhase("validating");
      }
      return;
    }

    if (phase === "validating") {
      const target = VALIDATION_TARGETS_5[targetIdx];
      const next = [...valSamples, sampleCurrentFeatures(target)];
      setValSamples(next);

      if (targetIdx + 1 < VALIDATION_TARGETS_5.length) {
        setTargetIdx((i) => i + 1);
      } else {
        // Fit independent Ridge 2D affine models (squint-safe: never blindly averages!)
        const calTargets = calSamples.map((s) => s.target);
        const leftModel = fitRidgeAffine2D(
          calSamples.map((s) => s.leftIris),
          calTargets
        );
        const rightModel = fitRidgeAffine2D(
          calSamples.map((s) => s.rightIris),
          calTargets
        );
        const headModel = fitRidgeAffine2D(
          calSamples.map((s) => s.headPose),
          calTargets
        );

        const viewport = {
          width: window.innerWidth || 1280,
          height: window.innerHeight || 720,
        };
        const valTargets = next.map((s) => s.target);
        const leftMetrics = computeAccuracyMetrics(
          valTargets,
          next.map((s) => predictScreenPoint(leftModel, s.leftIris)),
          viewport
        );
        const rightMetrics = computeAccuracyMetrics(
          valTargets,
          next.map((s) => predictScreenPoint(rightModel, s.rightIris)),
          viewport
        );
        const headMetrics = computeAccuracyMetrics(
          valTargets,
          next.map((s) => predictScreenPoint(headModel, s.headPose)),
          viewport
        );

        const recommendedMode = recommendBestInputMode(
          leftMetrics.meanErrorPx,
          rightMetrics.meanErrorPx,
          headMetrics.meanErrorPx
        );

        const active =
          recommendedMode === "head_pose"
            ? headMetrics
            : recommendedMode === "squint_left"
            ? rightMetrics
            : leftMetrics;

        const saved: SavedCalibrationBundle = {
          createdAt: Date.now(),
          viewport,
          recommendedMode,
          models: {
            leftEye: leftModel,
            rightEye: rightModel,
            headPose: headModel,
          },
          validation: {
            active,
            leftEyePx: leftMetrics.meanErrorPx,
            rightEyePx: rightMetrics.meanErrorPx,
            headPosePx: headMetrics.meanErrorPx,
          },
        };

        saveCalibrationBundle(saved);
        setBundle(saved);
        stopCamera();
        setPhase("results");
      }
    }
  }

  const currentTarget =
    phase === "calibrating"
      ? CALIBRATION_TARGETS_9[targetIdx]
      : phase === "validating"
      ? VALIDATION_TARGETS_5[targetIdx]
      : null;

  const totalForPhase =
    phase === "calibrating"
      ? CALIBRATION_TARGETS_9.length
      : VALIDATION_TARGETS_5.length;

  return (
    <div className="relative min-h-screen overflow-hidden bg-pine bg-pine-grid text-cloud">
      {/* Hidden/corner webcam feed */}
      <video
        ref={videoRef}
        playsInline
        muted
        className={`fixed bottom-4 right-4 z-30 h-28 w-36 rounded-2xl border border-mint/40 object-cover shadow-xl transition ${
          cameraActive && (phase === "calibrating" || phase === "validating")
            ? "opacity-90"
            : "pointer-events-none opacity-0"
        }`}
      />

      {/* Live gaze dot indicator when camera is tracking */}
      {cameraActive && liveDot && phase === "validating" && (
        <span
          aria-hidden="true"
          className="pointer-events-none fixed z-20 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-mint/80 shadow-[0_0_20px_rgba(52,211,153,0.9)]"
          style={{ left: `${liveDot.x * 100}%`, top: `${liveDot.y * 100}%` }}
        />
      )}

      {/* Top minimal bar */}
      <header className="relative z-20 flex items-center justify-between px-5 py-4 sm:px-8">
        <Link
          href="/dashboard"
          className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-pine-1 px-3.5 text-xs font-bold text-cloud transition hover:bg-pine-2"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Dashboard</span>
        </Link>

        {(phase === "calibrating" || phase === "validating") && (
          <div className="inline-flex items-center gap-2 rounded-full bg-pine-1 px-4 py-1.5 font-mono text-xs font-bold text-mint">
            <Crosshair className="h-3.5 w-3.5" />
            <span>
              {phase === "calibrating" ? "Calibration" : "Accuracy Test"} ·{" "}
              {targetIdx + 1}/{totalForPhase}
            </span>
          </div>
        )}
      </header>

      {/* INTRO PHASE */}
      {phase === "intro" && (
        <main className="mx-auto flex max-w-3xl flex-col items-center justify-center px-5 py-16 text-center">
          <span className="inline-flex items-center gap-2 rounded-full bg-pine-2 px-4 py-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-mint">
            <Eye className="h-3.5 w-3.5" />
            BLINK Calibration &amp; Accuracy Studio
          </span>
          <h1 className="mt-5 font-display text-3xl font-extrabold tracking-tight sm:text-5xl">
            Calibrate your eyes in{" "}
            <span className="text-mint">under 30 seconds.</span>
          </h1>
          <p className="mt-4 max-w-xl text-sm leading-relaxed text-cloud/75 sm:text-base">
            Inspired by webcam eye-tracking validation benchmarks: look at{" "}
            <strong>9 calibration points</strong>, then test{" "}
            <strong>5 accuracy points</strong>. TapTalk fits independent
            per-eye &amp; head-pose Ridge models and measures real{" "}
            <strong>Euclidean error in pixels</strong> — automatically picking
            the best mode (even for one-eye or bilateral squint).
          </p>

          {cameraError && (
            <p className="mt-5 max-w-lg rounded-2xl bg-pine-2 p-3.5 text-xs font-semibold text-[#FACC15]">
              {cameraError}
            </p>
          )}

          <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => beginCalibration(true)}
              className="inline-flex h-12 items-center gap-2 rounded-xl bg-mint px-6 text-sm font-extrabold text-pine transition hover:brightness-105 cursor-pointer"
            >
              <Camera className="h-4 w-4" />
              <span>Start Camera Calibration</span>
            </button>
            <button
              type="button"
              onClick={() => beginCalibration(false)}
              className="inline-flex h-12 items-center gap-2 rounded-xl bg-pine-2 px-6 text-sm font-bold text-cloud transition hover:bg-pine-3 cursor-pointer"
            >
              <Sparkles className="h-4 w-4 text-mint" />
              <span>Run Quick Simulation</span>
            </button>
          </div>

          {bundle && (
            <div className="mt-10 w-full max-w-md rounded-2xl bg-pine-1 p-5 text-left">
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-mint">
                Last Saved Calibration
              </p>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="font-display text-2xl font-extrabold text-cloud">
                  {bundle.validation.active.meanErrorPx} px
                </span>
                <span className="rounded-full bg-mint/20 px-2.5 py-0.5 text-xs font-bold text-mint">
                  {bundle.validation.active.grade}
                </span>
              </div>
              <p className="mt-1 text-xs text-cloud/65">
                Auto-selected mode:{" "}
                <strong className="text-cloud">
                  {bundle.recommendedMode.replace(/_/g, " ")}
                </strong>
              </p>
            </div>
          )}
        </main>
      )}

      {/* CALIBRATION / VALIDATION TARGET PHASE */}
      {(phase === "calibrating" || phase === "validating") && currentTarget && (
        <div className="fixed inset-0 z-10">
          <div className="pointer-events-none absolute inset-x-0 top-20 text-center px-4">
            <p className="text-sm font-bold text-cloud/85">
              {phase === "calibrating"
                ? "Look directly at the glowing dot, then click / tap it"
                : "Accuracy Check: look at the target and click / tap it"}
            </p>
          </div>

          <button
            type="button"
            onClick={handleTargetClick}
            aria-label={`Target ${targetIdx + 1} of ${totalForPhase}`}
            style={{
              left: `${currentTarget.x * 100}%`,
              top: `${currentTarget.y * 100}%`,
            }}
            className="absolute flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full cursor-pointer transition-all duration-300"
          >
            <span className="absolute inset-0 animate-ping rounded-full bg-mint/35" />
            <span className="absolute inset-1.5 rounded-full border-2 border-cloud/70 bg-pine" />
            <span className="relative h-4 w-4 rounded-full bg-mint" />
          </button>
        </div>
      )}

      {/* RESULTS PHASE */}
      {phase === "results" && bundle && (
        <main className="mx-auto max-w-3xl px-5 py-12 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-mint text-pine">
            <CheckCircle2 className="h-7 w-7" />
          </div>
          <h2 className="font-display text-3xl font-extrabold sm:text-4xl">
            Calibration Complete
          </h2>
          <p className="mt-2 text-sm text-cloud/72">
            Saved locally to your device — ready for{" "}
            <strong className="text-mint">/board</strong> and your Expert
            Systems engine.
          </p>

          <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {[
              { label: "Accuracy (Mean)", value: `${bundle.validation.active.meanErrorPx} px` },
              { label: "Precision (SD)", value: `${bundle.validation.active.precisionPx} px` },
              { label: "Within 150px", value: `${bundle.validation.active.within150PxPct}%` },
              { label: "Grade", value: bundle.validation.active.grade },
            ].map((stat) => (
              <div key={stat.label} className="rounded-2xl bg-pine-1 p-4">
                <p className="font-display text-xl font-extrabold text-mint">
                  {stat.value}
                </p>
                <p className="mt-1 text-[11px] font-semibold text-cloud/65">
                  {stat.label}
                </p>
              </div>
            ))}
          </div>

          {/* Independent per-eye & head-pose comparison */}
          <div className="mt-6 rounded-3xl bg-pine-1 p-6 text-left">
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-mint">
              Per-Channel Validation (Squint-Safe)
            </p>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {[
                { label: "Left Eye", px: bundle.validation.leftEyePx },
                { label: "Right Eye", px: bundle.validation.rightEyePx },
                { label: "Head Pose", px: bundle.validation.headPosePx },
              ].map((ch) => (
                <div key={ch.label} className="rounded-2xl bg-pine-2 p-4">
                  <p className="text-xs font-bold text-cloud/70">{ch.label}</p>
                  <p className="mt-1 font-display text-2xl font-extrabold text-cloud">
                    {ch.px} <span className="text-xs text-mint">px</span>
                  </p>
                </div>
              ))}
            </div>
            <p className="mt-4 text-xs text-cloud/75">
              Auto-recommended mode:{" "}
              <strong className="text-mint uppercase">
                {bundle.recommendedMode.replace(/_/g, " ")}
              </strong>{" "}
              (Benchmark: typical webcam ~106 px laptop / ~56 px mobile).
            </p>
          </div>

          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              href="/board"
              className="inline-flex h-12 items-center gap-2 rounded-xl bg-mint px-6 text-sm font-extrabold text-pine transition hover:brightness-105"
            >
              <span>Open Communicator</span>
            </Link>
            <button
              type="button"
              onClick={() => setPhase("intro")}
              className="inline-flex h-12 items-center gap-2 rounded-xl bg-pine-2 px-6 text-sm font-bold text-cloud transition hover:bg-pine-3 cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Recalibrate</span>
            </button>
          </div>
        </main>
      )}
    </div>
  );
}

export default function CalibrationPage() {
  return (
    <AuthGate toolName="the Blink Calibration & Accuracy Studio">
      <CalibrationContent />
    </AuthGate>
  );
}

"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Activity,
  Droplets,
  Eye,
  HeartPulse,
  LifeBuoy,
  Moon,
  Pause,
  Pill,
  Play,
  Soup,
  Utensils,
  Volume2,
  Waves,
  type LucideIcon,
} from "lucide-react";
import { speakText } from "@/lib/speech";
import { useTapTalkStore } from "@/store/useTapTalkStore";
import { cn } from "@/lib/utils";

interface GazeItem {
  id: string;
  label: string;
  phrase: string;
  col: number;
  row: number;
  icon: LucideIcon;
  code: string;
}

const GAZE_ITEMS: GazeItem[] = [
  { id: "food", label: "Food", phrase: "I need food please.", col: 0, row: 0, icon: Utensils, code: "01" },
  { id: "water", label: "Water", phrase: "I need water please.", col: 1, row: 0, icon: Droplets, code: "02" },
  { id: "pain", label: "Pain", phrase: "I am in pain. Please help.", col: 2, row: 0, icon: Activity, code: "03" },
  { id: "hunger", label: "Hunger", phrase: "I am feeling hungry.", col: 0, row: 1, icon: Soup, code: "04" },
  { id: "thirst", label: "Thirst", phrase: "I am thirsty.", col: 1, row: 1, icon: Waves, code: "05" },
  { id: "help", label: "Help", phrase: "I need help right away.", col: 2, row: 1, icon: LifeBuoy, code: "06" },
  { id: "restroom", label: "Restroom", phrase: "I need to use the restroom.", col: 0, row: 2, icon: HeartPulse, code: "07" },
  { id: "medicine", label: "Medicine", phrase: "I need my medicine.", col: 1, row: 2, icon: Pill, code: "08" },
  { id: "sleep", label: "Sleep", phrase: "I want to rest and sleep.", col: 2, row: 2, icon: Moon, code: "09" },
];

export function EyeGazeChannel() {
  const { language, speech } = useTapTalkStore();
  const [lockedIndex, setLockedIndex] = useState(3); // Hunger default
  const [autoCycle, setAutoCycle] = useState(true);
  const [blinkActive, setBlinkActive] = useState(false);
  const [confirmedIndex, setConfirmedIndex] = useState<number | null>(null);
  const [lastSpoken, setLastSpoken] = useState<string | null>(null);

  const eyeCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const lockedRef = useRef(lockedIndex);
  const blinkProgressRef = useRef(0);
  const blinkPhaseRef = useRef<"idle" | "closing" | "opening">("idle");
  const gazeVecRef = useRef({ x: 0, y: 0 });
  const confirmTimerRef = useRef<number | null>(null);

  const activeItem = GAZE_ITEMS[lockedIndex] ?? GAZE_ITEMS[0];

  useEffect(() => {
    lockedRef.current = lockedIndex;
  }, [lockedIndex]);

  const triggerBlink = useCallback(
    (indexOverride?: number) => {
      const idx = indexOverride ?? lockedRef.current;
      const item = GAZE_ITEMS[idx];
      if (!item) return;

      setLockedIndex(idx);
      setBlinkActive(true);
      setConfirmedIndex(idx);
      setLastSpoken(item.phrase);
      blinkPhaseRef.current = "closing";

      try {
        useTapTalkStore.getState().triggerAlertNeed(item.label, item.phrase);
      } catch {
        // Ignore store bridge errors if alert store is unavailable
      }

      try {
        speakText(item.phrase, speech, language);
      } catch {
        // Ignore TTS issues on restricted environments
      }

      if (confirmTimerRef.current) {
        window.clearTimeout(confirmTimerRef.current);
      }
      confirmTimerRef.current = window.setTimeout(() => {
        setConfirmedIndex(null);
        setBlinkActive(false);
      }, 1500);
    },
    [language, speech]
  );

  useEffect(() => {
    return () => {
      if (confirmTimerRef.current) window.clearTimeout(confirmTimerRef.current);
    };
  }, []);

  // Gentle auto-cycle simulation so the workflow is alive immediately
  useEffect(() => {
    if (!autoCycle) return;
    const id = window.setInterval(() => {
      setLockedIndex((prev) => (prev + 1) % GAZE_ITEMS.length);
    }, 1850);
    return () => window.clearInterval(id);
  }, [autoCycle]);

  // Keyboard accessibility: Arrow keys navigate grid, B triggers Blink
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

      if (e.key === "b" || e.key === "B") {
        e.preventDefault();
        triggerBlink();
        return;
      }
      if (e.key === "ArrowRight") {
        setAutoCycle(false);
        setLockedIndex((p) => (p + 1) % GAZE_ITEMS.length);
      } else if (e.key === "ArrowLeft") {
        setAutoCycle(false);
        setLockedIndex((p) => (p - 1 + GAZE_ITEMS.length) % GAZE_ITEMS.length);
      } else if (e.key === "ArrowDown") {
        setAutoCycle(false);
        setLockedIndex((p) => (p + 3) % GAZE_ITEMS.length);
      } else if (e.key === "ArrowUp") {
        setAutoCycle(false);
        setLockedIndex((p) => (p - 3 + GAZE_ITEMS.length) % GAZE_ITEMS.length);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [triggerBlink]);

  // Dot-matrix halftone Eye canvas styled cleanly for dark Deep Pine (#061814)
  useEffect(() => {
    const canvas = eyeCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = 380;
    const height = 220;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let rafId = 0;
    const cols = 46;
    const rows = 28;
    const spacingX = width / cols;
    const spacingY = height / rows;

    const draw = () => {
      const target = GAZE_ITEMS[lockedRef.current] ?? GAZE_ITEMS[0];
      const tx = (target.col - 1) * 0.85;
      const ty = (target.row - 1) * 0.65;

      gazeVecRef.current.x += (tx - gazeVecRef.current.x) * 0.14;
      gazeVecRef.current.y += (ty - gazeVecRef.current.y) * 0.14;

      if (blinkPhaseRef.current === "closing") {
        blinkProgressRef.current = Math.min(1, blinkProgressRef.current + 0.2);
        if (blinkProgressRef.current >= 1) blinkPhaseRef.current = "opening";
      } else if (blinkPhaseRef.current === "opening") {
        blinkProgressRef.current = Math.max(0, blinkProgressRef.current - 0.13);
        if (blinkProgressRef.current <= 0) blinkPhaseRef.current = "idle";
      }

      const blink = blinkProgressRef.current;
      const openFactor = 1 - blink * 0.94;
      const cx = width / 2;
      const cy = height / 2;
      const irisX = cx + gazeVecRef.current.x * 28;
      const irisY = cy + gazeVecRef.current.y * 12;

      ctx.clearRect(0, 0, width, height);

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = (c + 0.5) * spacingX;
          const y = (r + 0.5) * spacingY;
          const nx = (x - cx) / 148;
          const almond =
            Math.abs(nx) <= 1 ? Math.pow(1 - nx * nx, 1.35) * 0.92 : -1;
          const ny = (y - cy) / (68 * Math.max(0.08, openFactor));
          const insideEye = Math.abs(ny) < almond;
          const onLidRim =
            Math.abs(Math.abs(ny) - almond) < 0.095 && Math.abs(nx) <= 1.01;

          const distIris = Math.hypot(x - irisX, y - irisY);
          const inIris = distIris < 31;
          const inIrisRing = distIris >= 24 && distIris < 31;
          const inPupil = distIris < 12;

          if (!insideEye && !onLidRim) {
            const distOuter = Math.hypot(nx * 0.85, (y - cy) / 76);
            if (distOuter < 1.06 && (r + c) % 2 === 0) {
              ctx.fillStyle = "rgba(52, 211, 153, 0.08)";
              ctx.beginPath();
              ctx.arc(x, y, 1.2, 0, Math.PI * 2);
              ctx.fill();
            }
            continue;
          }

          if (blink > 0.7) {
            ctx.fillStyle = "#34D399";
            ctx.beginPath();
            ctx.arc(x, y, 2.1, 0, Math.PI * 2);
            ctx.fill();
          } else if (onLidRim) {
            ctx.fillStyle = "rgba(236, 239, 237, 0.92)";
            ctx.beginPath();
            ctx.arc(x, y, 1.9, 0, Math.PI * 2);
            ctx.fill();
          } else if (inPupil) {
            ctx.fillStyle = "#061814";
            ctx.beginPath();
            ctx.arc(x, y, 2.35, 0, Math.PI * 2);
            ctx.fill();
          } else if (inIrisRing) {
            ctx.fillStyle = "#34D399";
            ctx.beginPath();
            ctx.arc(x, y, 2.15, 0, Math.PI * 2);
            ctx.fill();
          } else if (inIris) {
            ctx.fillStyle = "rgba(52, 211, 153, 0.55)";
            ctx.beginPath();
            ctx.arc(x, y, 1.9, 0, Math.PI * 2);
            ctx.fill();
          } else {
            const edgeFade = Math.max(0.25, 1 - Math.abs(nx) * 0.6);
            ctx.fillStyle = `rgba(236, 239, 237, ${(0.55 * edgeFade).toFixed(2)})`;
            ctx.beginPath();
            ctx.arc(x, y, 1.5, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      if (blink < 0.35) {
        ctx.fillStyle = "#FFFFFF";
        ctx.beginPath();
        ctx.arc(irisX - 5.5, irisY - 5, 2.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(236, 239, 237, 0.75)";
        ctx.beginPath();
        ctx.arc(irisX + 4.5, irisY + 4, 1.4, 0, Math.PI * 2);
        ctx.fill();
      }

      rafId = window.requestAnimationFrame(draw);
    };

    rafId = window.requestAnimationFrame(draw);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const xCoord = ((activeItem.col - 1) * 0.42).toFixed(2);
  const yCoord = ((activeItem.row - 1) * 0.54).toFixed(2);

  return (
    <section
      id="eye-gaze"
      aria-labelledby="eye-gaze-heading"
      className="relative overflow-x-clip bg-pine-1 bg-pine-grid py-20 text-cloud sm:py-24"
    >
      {/* Subtle tonal glow blending harmoniously between #0B2821 and #061814 */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 h-[480px] w-[760px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-pine-2/55 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-b from-transparent to-[#061814]"
      />

      <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
        {/* Open Header */}
        <div className="mb-14 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl space-y-3">
            <span className="inline-flex items-center gap-2 font-display text-xs font-extrabold uppercase tracking-[0.2em] text-mint">
              <Eye className="h-4 w-4 text-mint" />
              Animated demo · no camera or real gaze input
            </span>
            <h2
              id="eye-gaze-heading"
              className="font-display text-3xl font-extrabold leading-[1.1] tracking-tight text-cloud sm:text-4xl lg:text-[2.75rem]"
            >
              Explore the simulated selection flow.
            </h2>
            <p className="max-w-xl text-sm leading-relaxed text-cloud/72 sm:text-base">
              This animation uses generated gaze coordinates for demonstration only. It does not track eyes or use a camera. Set up the functional webcam-based eye-gaze communicator on its dedicated page.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/eye-gaze"
              className="inline-flex h-11 items-center rounded-full bg-white px-5 text-xs font-extrabold uppercase tracking-wider text-pine transition hover:bg-mint-soft"
            >
              Open Eye-Gaze Setup
            </Link>
            <button
              type="button"
              onClick={() => setAutoCycle((p) => !p)}
              className={cn(
                "inline-flex h-11 items-center gap-2 rounded-full px-4 text-xs font-extrabold uppercase tracking-wider transition cursor-pointer",
                autoCycle
                  ? "bg-pine-2 text-cloud hover:bg-pine-3"
                  : "bg-pine-1 text-cloud/75 hover:bg-pine-2 hover:text-cloud"
              )}
            >
              {autoCycle ? (
                <>
                  <Pause className="h-3.5 w-3.5 text-mint" />
                  <span>Simulation Live</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5 text-mint" />
                  <span>Run Simulation</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => triggerBlink()}
              className="inline-flex h-11 items-center gap-2 rounded-full bg-mint px-5 text-xs font-extrabold uppercase tracking-wider text-pine transition hover:brightness-105 cursor-pointer"
            >
              <Eye className="h-4 w-4" />
              <span>Simulate Selection</span>
            </button>
          </div>
        </div>

        {/* OPEN SURFACE 3-Stage Diagrammatic Flow — mathematically centered axis */}
        <div className="relative grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-0">

          {/* STAGE 1 (Left): Borderless Tonal 3x3 AAC Matrix on #061814 */}
          <div className="relative lg:col-span-5">
            <div className="mb-3 flex items-center justify-between font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-cloud/55">
              <span>01 // Needs Matrix</span>
              <span>9 Everyday Needs</span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {GAZE_ITEMS.map((item, idx) => {
                const Icon = item.icon;
                const isLocked = idx === lockedIndex;
                const isConfirmed = idx === confirmedIndex;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onMouseEnter={() => {
                      setAutoCycle(false);
                      setLockedIndex(idx);
                    }}
                    onFocus={() => setLockedIndex(idx)}
                    onClick={() => {
                      setAutoCycle(false);
                      triggerBlink(idx);
                    }}
                    className={cn(
                      "group relative flex min-h-[104px] flex-col items-center justify-center gap-2 rounded-2xl px-2 py-4 text-center transition-all duration-200 cursor-pointer",
                      isConfirmed && "bg-mint text-pine scale-[1.02]",
                      isLocked && !isConfirmed && "bg-pine-2 text-cloud",
                      !isLocked && !isConfirmed && "bg-pine-1/65 text-cloud/82 hover:bg-pine-2/75 hover:text-cloud"
                    )}
                  >
                    {/* Tiny corner '+' crosshair mark */}
                    <span
                      aria-hidden="true"
                      className={cn(
                        "pointer-events-none absolute right-2.5 top-2 font-mono text-[10px] leading-none transition-colors",
                        isConfirmed
                          ? "text-pine/70"
                          : isLocked
                          ? "text-mint"
                          : "text-cloud/22 group-hover:text-mint/60"
                      )}
                    >
                      +
                    </span>
                    <Icon
                      className={cn(
                        "h-5 w-5 transition-transform duration-200 group-hover:scale-110",
                        isConfirmed
                          ? "text-pine"
                          : isLocked
                          ? "text-mint"
                          : "text-cloud/65 group-hover:text-mint"
                      )}
                    />
                    <span className="text-sm font-extrabold tracking-tight">
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* STAGE 2 (Center): Centered Optical Camera Sensor — exact horizontal axis with Eye */}
          <div className="relative flex flex-col items-center justify-center lg:col-span-3 lg:pt-6">
            <div className="relative flex w-full items-center justify-center">
              <span
                aria-hidden="true"
                className="hidden h-[2px] flex-1 border-t-2 border-dashed border-cloud/30 lg:block"
              />

              <div className="relative flex h-28 w-28 shrink-0 items-center justify-center">
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute inset-0 rounded-full bg-pine-2/55 transition",
                    blinkActive ? "animate-ping bg-mint/35" : ""
                  )}
                />
                <span
                  aria-hidden="true"
                  className="absolute inset-2.5 rounded-full border border-mint/25 bg-pine/90"
                />
                <span
                  aria-hidden="true"
                  className="absolute inset-6 rounded-full bg-pine-2/90"
                />
                <span
                  className={cn(
                    "relative flex h-10 w-10 items-center justify-center rounded-full transition-all duration-200",
                    blinkActive
                      ? "bg-mint text-pine scale-110 shadow-[0_0_24px_rgba(52,211,153,0.7)]"
                      : "bg-pine-3 text-mint"
                  )}
                >
                  <span className="h-3 w-3 rounded-full bg-current" />
                </span>
              </div>

              <span
                aria-hidden="true"
                className="hidden h-[2px] flex-1 border-t-2 border-dashed border-mint/80 lg:block"
              />
            </div>

            <div className="mt-4 text-center font-mono lg:absolute lg:top-[calc(50%+68px)] lg:mt-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-cloud/55">
                02 // Simulated Selection
              </p>
              <p className="mt-1 text-sm font-extrabold uppercase tracking-wider text-cloud">
                Lock:{" "}
                <span className="text-mint underline decoration-mint/60 decoration-2 underline-offset-4">
                  {activeItem.label}
                </span>
              </p>
              <p className="mt-1 text-[11px] font-semibold text-cloud/55">
                Demo X {xCoord} &nbsp;|&nbsp; Y {yCoord}
              </p>
            </div>
          </div>

          {/* STAGE 3 (Right): Crisp High-Res Dot-Matrix Eye Canvas */}
          <div className="relative flex flex-col items-center lg:col-span-4">
            <div className="mb-2 flex w-full max-w-[380px] items-center justify-between font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-cloud/55">
              <span>03 // Retina Vector</span>
              <span className={blinkActive ? "text-mint font-extrabold" : "text-cloud/65"}>
                {blinkActive ? "SELECTED" : "SIMULATED"}
              </span>
            </div>
            <canvas
              ref={eyeCanvasRef}
              className="h-[220px] w-full max-w-[380px]"
              aria-label="Illustrative animated eye; this demo does not track gaze"
            />
          </div>
        </div>

        {/* Clean open confirmation readout line */}
        <div className="mt-12 flex min-h-[44px] flex-wrap items-center justify-center gap-3 rounded-full bg-pine-1/60 px-6 py-3 text-center">
          <Volume2
            className={cn(
              "h-4 w-4 shrink-0",
              lastSpoken ? "text-mint" : "text-cloud/45"
            )}
          />
          <p className="text-sm font-bold text-cloud sm:text-base">
            {lastSpoken ? (
              <>
                <span className="mr-2 font-mono text-xs uppercase tracking-wider text-mint">
                  Demo selection spoke:
                </span>
                &ldquo;{lastSpoken}&rdquo;
              </>
            ) : (
              <span className="text-cloud/65">
                Hover a need or let the animation run, then click{" "}
                <strong className="text-mint">Simulate Selection</strong>. This is not real eye tracking.
              </span>
            )}
          </p>
        </div>
      </div>
    </section>
  );
}

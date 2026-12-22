"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Activity,
  BedDouble,
  Cross,
  Droplets,
  Eye,
  LifeBuoy,
  Pause,
  Pill,
  Play,
  ScanEye,
  Soup,
  Utensils,
  Volume2,
  Waves,
} from "lucide-react";
import { speakText } from "@/lib/speech";
import type { SpeechSettings } from "@/types/aac";

interface GazeTile {
  id: string;
  code: string;
  label: string;
  phrase: string;
  row: number; // 0..2
  col: number; // 0..2
  icon: React.ComponentType<{ className?: string }>;
}

const GAZE_TILES: GazeTile[] = [
  {
    id: "food",
    code: "01",
    label: "Food",
    phrase: "I need food please.",
    row: 0,
    col: 0,
    icon: Utensils,
  },
  {
    id: "water",
    code: "02",
    label: "Water",
    phrase: "I need water please.",
    row: 0,
    col: 1,
    icon: Droplets,
  },
  {
    id: "pain",
    code: "03",
    label: "Pain",
    phrase: "I am in pain. Please help.",
    row: 0,
    col: 2,
    icon: Activity,
  },
  {
    id: "hunger",
    code: "04",
    label: "Hunger",
    phrase: "I am hungry.",
    row: 1,
    col: 0,
    icon: Soup,
  },
  {
    id: "thirst",
    code: "05",
    label: "Thirst",
    phrase: "I am thirsty.",
    row: 1,
    col: 1,
    icon: Waves,
  },
  {
    id: "help",
    code: "06",
    label: "Help",
    phrase: "I need help right now.",
    row: 1,
    col: 2,
    icon: LifeBuoy,
  },
  {
    id: "restroom",
    code: "07",
    label: "Restroom",
    phrase: "I need to use the restroom.",
    row: 2,
    col: 0,
    icon: Cross,
  },
  {
    id: "medicine",
    code: "08",
    label: "Medicine",
    phrase: "I need my medicine.",
    row: 2,
    col: 1,
    icon: Pill,
  },
  {
    id: "sleep",
    code: "09",
    label: "Sleep",
    phrase: "I am tired. I want to sleep.",
    row: 2,
    col: 2,
    icon: BedDouble,
  },
];

const DEFAULT_SPEECH_SETTINGS: SpeechSettings = {
  rate: 0.96,
  pitch: 1.0,
  volume: 1.0,
  wordPauseMs: 120,
  speakOnTap: true,
};

/**
 * Pure canvas dot-matrix / halftone Eye that tracks toward the active gaze tile
 * and plays a smooth blinking eyelid animation on selection confirm.
 */
function HalftoneEyeCanvas({
  targetRow,
  targetCol,
  blinkSignal,
  isConfirmed,
}: {
  targetRow: number;
  targetCol: number;
  blinkSignal: number;
  isConfirmed: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animStateRef = useRef({
    pupilX: -0.45,
    pupilY: 0,
    targetX: -0.45,
    targetY: 0,
    blinkProgress: 0, // 0 = open, 1 = closed
    blinkStartTime: -1,
    lastSignal: 0,
    confirmed: false,
  });

  useEffect(() => {
    // Map the 3x3 grid on the LEFT side of the layout into eye gaze vectors.
    // Eye looks predominantly leftward toward the grid, with subtle X depth per column
    // and strong Y tracking per row.
    const xByCol = [-0.88, -0.64, -0.42];
    const yByRow = [-0.52, 0, 0.52];
    animStateRef.current.targetX = xByCol[targetCol] ?? -0.6;
    animStateRef.current.targetY = yByRow[targetRow] ?? 0;
  }, [targetRow, targetCol]);

  useEffect(() => {
    animStateRef.current.confirmed = isConfirmed;
  }, [isConfirmed]);

  useEffect(() => {
    if (blinkSignal !== animStateRef.current.lastSignal) {
      animStateRef.current.lastSignal = blinkSignal;
      animStateRef.current.blinkStartTime = performance.now();
    }
  }, [blinkSignal]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    let rafId = 0;

    const draw = (now: number) => {
      const state = animStateRef.current;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = 340;
      const height = 220;

      if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
        canvas.width = width * dpr;
        canvas.height = height * dpr;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      // Smoothly interpolate pupil toward target
      const lerp = prefersReduced ? 1 : 0.14;
      state.pupilX += (state.targetX - state.pupilX) * lerp;
      state.pupilY += (state.targetY - state.pupilY) * lerp;

      // Compute blink openness curve (smooth close + open over 300ms)
      let blink = 0;
      if (state.blinkStartTime >= 0) {
        const elapsed = now - state.blinkStartTime;
        const duration = prefersReduced ? 120 : 300;
        if (elapsed < duration) {
          const t = elapsed / duration;
          // Fast close, smooth reopen
          blink = t < 0.42 ? Math.sin((t / 0.42) * (Math.PI / 2)) : Math.cos(((t - 0.42) / 0.58) * (Math.PI / 2));
        } else {
          state.blinkStartTime = -1;
          blink = 0;
        }
      }
      state.blinkProgress = blink;

      const cx = width * 0.5;
      const cy = height * 0.5;
      const eyeHalfW = 128;
      const eyeMaxHalfH = 56;
      const currentOpenFactor = Math.max(0.03, 1 - blink * 0.97);
      const eyeHalfH = eyeMaxHalfH * currentOpenFactor;

      const pupilCx = cx + state.pupilX * 42;
      const pupilCy = cy + state.pupilY * 22;
      const irisRadius = 38;
      const pupilRadius = 15;

      // Subtle corner crosshair reticles inside the eye frame
      ctx.strokeStyle = "rgba(236, 239, 237, 0.14)";
      ctx.lineWidth = 1;
      const drawMark = (x: number, y: number) => {
        ctx.beginPath();
        ctx.moveTo(x - 5, y);
        ctx.lineTo(x + 5, y);
        ctx.moveTo(x, y - 5);
        ctx.lineTo(x, y + 5);
        ctx.stroke();
      };
      drawMark(18, 18);
      drawMark(width - 18, 18);
      drawMark(18, height - 18);
      drawMark(width - 18, height - 18);

      // Dot-matrix halftone grid
      const step = 6.5;
      for (let y = 14; y < height - 14; y += step) {
        for (let x = 14; x < width - 14; x += step) {
          const dx = (x - cx) / eyeHalfW;
          const absDx = Math.abs(dx);

          // Almond eye contour equation: yMax = eyeHalfH * (1 - dx^2)^0.78
          const inHoriz = absDx <= 1.08;
          const almondY = inHoriz && absDx <= 1 ? eyeHalfH * Math.pow(Math.max(0, 1 - dx * dx), 0.78) : 0;
          const dyFromCenter = Math.abs(y - cy);
          const insideEye = absDx <= 1 && dyFromCenter <= almondY;
          const distToLid = Math.abs(dyFromCenter - almondY);

          let radius = 0;
          let color = "#ECEFED";
          let alpha = 0;

          if (absDx <= 1.02 && distToLid < 5.5) {
            // Crisp upper/lower eyelid rim dots
            const rimStrength = 1 - distToLid / 5.5;
            radius = 1.0 + rimStrength * 1.45;
            color = state.confirmed ? "#34D399" : "#ECEFED";
            alpha = 0.45 + rimStrength * 0.55;
          } else if (insideEye) {
            const pDx = x - pupilCx;
            const pDy = y - pupilCy;
            const pDist = Math.sqrt(pDx * pDx + pDy * pDy);

            // Specular catchlight dot offset top-left of pupil
            const glintDist = Math.sqrt(
              (x - (pupilCx - 11)) ** 2 + (y - (pupilCy - 11)) ** 2
            );

            if (glintDist < 6.2) {
              radius = 2.45;
              color = "#FFFFFF";
              alpha = 0.98;
            } else if (pDist < pupilRadius) {
              // Deep hollow pupil center with faint inner ring
              radius = pDist < pupilRadius * 0.4 ? 0.55 : 0.9;
              color = state.confirmed ? "#34D399" : "#ECEFED";
              alpha = 0.16;
            } else if (pDist < irisRadius) {
              // Radial dot-matrix iris texture
              const norm = (pDist - pupilRadius) / (irisRadius - pupilRadius);
              const angle = Math.atan2(pDy, pDx);
              const spoke = 0.72 + 0.28 * Math.sin(angle * 12);
              const ringBoost = norm > 0.76 ? 1.25 : 0.85;
              radius = Math.min(2.65, (1.15 + norm * 1.15) * spoke * ringBoost);
              color = "#34D399";
              alpha = 0.58 + norm * 0.38;
            } else {
              // Sclera halftone shading (brighter in middle, sparser near corners)
              const edgeFade = Math.max(0.18, 1 - absDx * 0.72);
              const lidShadow = 1 - Math.min(1, dyFromCenter / Math.max(1, almondY));
              const shade = 0.3 + 0.7 * (edgeFade * 0.65 + lidShadow * 0.35);
              radius = 0.85 + shade * 0.95;
              color = "#ECEFED";
              alpha = 0.22 + shade * 0.28;
            }
          } else {
            // Subtle outer orbital halftone field framing the eye
            const browDist = Math.abs(y - (cy - eyeMaxHalfH - 18 + (dx * dx) * 16));
            if (absDx < 0.95 && browDist < 4.5) {
              radius = 0.95;
              color = "#ECEFED";
              alpha = (1 - absDx * 0.85) * 0.28;
            } else {
              const radial = Math.sqrt((x - cx) ** 2 / (155 ** 2) + (y - cy) ** 2 / (92 ** 2));
              if (radial > 0.88 && radial < 1.05) {
                radius = 0.68;
                color = state.confirmed ? "#34D399" : "#ECEFED";
                alpha = 0.14;
              }
            }
          }

          if (radius > 0.2 && alpha > 0.04) {
            ctx.globalAlpha = alpha;
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.arc(x, y, radius, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // Draw crisp glowing eyelid seam when blinking nearly closed
      if (blink > 0.72) {
        ctx.globalAlpha = (blink - 0.72) / 0.28;
        ctx.strokeStyle = "#34D399";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx - eyeHalfW * 0.9, cy);
        ctx.lineTo(cx + eyeHalfW * 0.9, cy);
        ctx.stroke();
      }

      ctx.globalAlpha = 1;
      rafId = window.requestAnimationFrame(draw);
    };

    rafId = window.requestAnimationFrame(draw);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      width={340}
      height={220}
      aria-hidden="true"
      className="h-auto w-full max-w-[340px]"
    />
  );
}

export function EyeGazeChannel() {
  const [activeId, setActiveId] = useState<string>("food");
  const [autoCycle, setAutoCycle] = useState<boolean>(false);
  const [blinkSignal, setBlinkSignal] = useState<number>(0);
  const [confirmedId, setConfirmedId] = useState<string | null>(null);
  const [spokenMessage, setSpokenMessage] = useState<string>(
    "Hover a need tile, then press Blink to Select (or B) to speak it."
  );
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const confirmTimerRef = useRef<number | null>(null);

  const activeTile =
    GAZE_TILES.find((t) => t.id === activeId) ?? GAZE_TILES[0];

  const triggerBlinkConfirm = useCallback(
    (tile: GazeTile) => {
      setActiveId(tile.id);
      setBlinkSignal((s) => s + 1);
      setConfirmedId(tile.id);
      setSpokenMessage(tile.phrase);
      setIsSpeaking(true);

      if (confirmTimerRef.current) {
        window.clearTimeout(confirmTimerRef.current);
      }
      confirmTimerRef.current = window.setTimeout(() => {
        setConfirmedId(null);
        setIsSpeaking(false);
      }, 1500);

      speakText(tile.phrase, DEFAULT_SPEECH_SETTINGS, "en", () => {
        setIsSpeaking(false);
      });
    },
    []
  );

  // Clean up timer on unmount
  useEffect(() => {
    return () => {
      if (confirmTimerRef.current) {
        window.clearTimeout(confirmTimerRef.current);
      }
    };
  }, []);

  // Optional auto-cycle mode to showcase continuous eye-tracking
  useEffect(() => {
    if (!autoCycle) return;
    const id = window.setInterval(() => {
      setActiveId((prev) => {
        const idx = GAZE_TILES.findIndex((t) => t.id === prev);
        const next = GAZE_TILES[(idx + 1) % GAZE_TILES.length];
        return next.id;
      });
    }, 1450);
    return () => window.clearInterval(id);
  }, [autoCycle]);

  // Keyboard controls: 'B' to blink-select, Arrow keys to shift locked tile
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.key === "b" || e.key === "B") {
        e.preventDefault();
        triggerBlinkConfirm(activeTile);
        return;
      }

      if (
        e.key === "ArrowUp" ||
        e.key === "ArrowDown" ||
        e.key === "ArrowLeft" ||
        e.key === "ArrowRight"
      ) {
        // Only intercept arrows when focus is inside this section
        const insideSection = target?.closest?.("[data-eye-gaze-channel]");
        if (!insideSection) return;
        e.preventDefault();
        const r = activeTile.row;
        const c = activeTile.col;
        const nextR =
          e.key === "ArrowUp"
            ? (r + 2) % 3
            : e.key === "ArrowDown"
            ? (r + 1) % 3
            : r;
        const nextC =
          e.key === "ArrowLeft"
            ? (c + 2) % 3
            : e.key === "ArrowRight"
            ? (c + 1) % 3
            : c;
        const found = GAZE_TILES.find((t) => t.row === nextR && t.col === nextC);
        if (found) {
          setAutoCycle(false);
          setActiveId(found.id);
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeTile, triggerBlinkConfirm]);

  // Compute normalized coordinates & scan line angle from eye toward active tile
  const gazeX = (-0.9 + activeTile.col * 0.24).toFixed(2);
  const gazeY = (-0.54 + activeTile.row * 0.54).toFixed(2);
  const scanTargetY = activeTile.row === 0 ? 18 : activeTile.row === 1 ? 50 : 82;

  return (
    <section
      id="eye-gaze-channel"
      data-eye-gaze-channel
      aria-labelledby="eye-gaze-heading"
      className="relative overflow-x-clip border-y border-[#ECEFED]/10 bg-[#061814] bg-pine-grid text-[#ECEFED]"
    >
      {/* Subtle ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#34D399]/35 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 h-[420px] w-[680px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#34D399]/[0.045] blur-3xl"
      />

      <div className="relative mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-24">
        {/* Section header */}
        <div className="mb-12 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#34D399]/30 bg-[#34D399]/10 px-3.5 py-1 font-sans text-xs font-semibold uppercase tracking-[0.16em] text-[#34D399]">
              <ScanEye className="h-3.5 w-3.5" aria-hidden="true" />
              Eye-Gaze &amp; Blink Channel
            </span>
            <h2
              id="eye-gaze-heading"
              className="mt-4 font-display text-3xl font-extrabold leading-[1.1] tracking-tight text-[#ECEFED] sm:text-4xl lg:text-5xl"
            >
              Look to lock.
              <br />
              <span className="text-[#34D399]">Blink to speak.</span>
            </h2>
            <p className="mt-4 max-w-xl font-sans text-base leading-relaxed text-[#ECEFED]/72 sm:text-lg">
              For users who cannot rely on touch, TapTalk maps optical gaze
              directly onto essential AAC tiles. Hover or tap any cell to lock
              focus, then trigger a blink to speak the full need aloud.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setAutoCycle((prev) => !prev)}
              className="inline-flex items-center gap-2 rounded-full border border-[#ECEFED]/20 bg-[#ECEFED]/[0.04] px-4 py-2.5 font-sans text-xs font-semibold uppercase tracking-[0.12em] text-[#ECEFED]/90 transition hover:border-[#34D399]/50 hover:text-[#34D399]"
            >
              {autoCycle ? (
                <>
                  <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                  Stop Scan
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  Auto-Cycle
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => triggerBlinkConfirm(activeTile)}
              className="inline-flex items-center gap-2 rounded-full bg-[#34D399] px-5 py-2.5 font-sans text-xs font-bold uppercase tracking-[0.12em] text-[#061814] shadow-[0_0_24px_rgba(52,211,153,0.28)] transition hover:brightness-105 active:scale-[0.98]"
            >
              <Eye className="h-4 w-4" aria-hidden="true" />
              Blink to Select
              <kbd className="ml-1 rounded border border-[#061814]/25 bg-[#061814]/10 px-1.5 py-0.5 font-mono text-[10px] font-bold">
                B
              </kbd>
            </button>
          </div>
        </div>

        {/* 3-Column Optical Gaze Architecture */}
        <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.72fr)_minmax(0,1fr)] lg:gap-4">
          {/* LEFT: Watermark-free Technical Crosshair (+) Communication Grid */}
          <div className="relative rounded-2xl border border-[#ECEFED]/15 bg-[#04110E]/85 p-4 sm:p-6">
            {/* Outer corner crosshair ticks */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -left-[5px] -top-[5px] font-mono text-xs leading-none text-[#34D399]/70"
            >
              +
            </span>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -right-[5px] -top-[5px] font-mono text-xs leading-none text-[#34D399]/70"
            >
              +
            </span>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-[5px] -left-[5px] font-mono text-xs leading-none text-[#34D399]/70"
            >
              +
            </span>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-[5px] -right-[5px] font-mono text-xs leading-none text-[#34D399]/70"
            >
              +
            </span>

            <div className="mb-4 flex items-center justify-between border-b border-[#ECEFED]/10 pb-3 font-mono text-[11px] uppercase tracking-[0.14em] text-[#ECEFED]/55">
              <span>Target Matrix // 3×3 AAC</span>
              <span className="text-[#34D399]">9 Needs</span>
            </div>

            {/* Pure CSS/SVG Crosshair grid */}
            <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
              {GAZE_TILES.map((tile) => {
                const Icon = tile.icon;
                const isActive = activeId === tile.id;
                const isConfirmed = confirmedId === tile.id;

                return (
                  <button
                    key={tile.id}
                    type="button"
                    onMouseEnter={() => {
                      setAutoCycle(false);
                      setActiveId(tile.id);
                    }}
                    onFocus={() => {
                      setAutoCycle(false);
                      setActiveId(tile.id);
                    }}
                    onClick={() => triggerBlinkConfirm(tile)}
                    aria-pressed={isActive}
                    className={[
                      "group relative flex min-h-[86px] flex-col items-start justify-between rounded-xl border p-3 text-left transition-all duration-150 sm:min-h-[104px] sm:p-4",
                      isConfirmed
                        ? "border-[#34D399] bg-[#34D399] text-[#061814] shadow-[0_0_28px_rgba(52,211,153,0.45)]"
                        : isActive
                        ? "border-[#34D399]/80 bg-[#34D399]/[0.12] text-[#ECEFED] shadow-[0_0_20px_rgba(52,211,153,0.16)]"
                        : "border-[#ECEFED]/12 bg-[#ECEFED]/[0.025] text-[#ECEFED]/80 hover:border-[#34D399]/50 hover:bg-[#ECEFED]/[0.05]",
                    ].join(" ")}
                  >
                    {/* Tiny corner '+' crosshair marks on each cell */}
                    <span
                      aria-hidden="true"
                      className={[
                        "pointer-events-none absolute right-2 top-1.5 font-mono text-[10px] leading-none transition-colors",
                        isConfirmed
                          ? "text-[#061814]/60"
                          : isActive
                          ? "text-[#34D399]"
                          : "text-[#ECEFED]/25",
                      ].join(" ")}
                    >
                      +
                    </span>

                    <div className="flex w-full items-center gap-2">
                      <span
                        className={[
                          "font-mono text-[10px] font-semibold tracking-widest",
                          isConfirmed
                            ? "text-[#061814]/75"
                            : isActive
                            ? "text-[#34D399]"
                            : "text-[#ECEFED]/40",
                        ].join(" ")}
                      >
                        {tile.code}
                      </span>
                    </div>

                    <div className="mt-2 flex w-full items-end justify-between gap-2">
                      <div>
                        <Icon
                          className={[
                            "mb-1.5 h-4 w-4 sm:h-5 sm:w-5",
                            isConfirmed
                              ? "text-[#061814]"
                              : isActive
                              ? "text-[#34D399]"
                              : "text-[#ECEFED]/65 group-hover:text-[#ECEFED]",
                          ].join(" ")}
                          aria-hidden="true"
                        />
                        <div className="font-display text-sm font-bold leading-tight sm:text-base">
                          {tile.label}
                        </div>
                      </div>
                      {isActive && !isConfirmed && (
                        <span
                          aria-hidden="true"
                          className="h-2 w-2 shrink-0 rounded-full bg-[#34D399] shadow-[0_0_8px_#34D399]"
                        />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* CENTER: Optical Camera / Sensor Tracking Module + Glowing Scan Line */}
          <div className="relative flex flex-col items-center justify-center rounded-2xl border border-[#ECEFED]/12 bg-[#04110E]/70 px-4 py-6 lg:min-h-[388px]">
            {/* Directional SVG scan line connecting Right (Eye) -> Left (Grid) */}
            <svg
              aria-hidden="true"
              viewBox="0 0 180 120"
              className="pointer-events-none absolute inset-0 hidden h-full w-full lg:block"
              preserveAspectRatio="none"
            >
              <defs>
                <linearGradient id="gaze-beam-grad" x1="100%" y1="50%" x2="0%" y2="50%">
                  <stop offset="0%" stopColor="#34D399" stopOpacity="0.12" />
                  <stop offset="50%" stopColor="#34D399" stopOpacity="0.85" />
                  <stop offset="100%" stopColor="#34D399" stopOpacity="1" />
                </linearGradient>
              </defs>
              {/* Soft guide line from right edge center to left edge targeted row */}
              <line
                x1="180"
                y1="60"
                x2="0"
                y2={String((scanTargetY / 100) * 120)}
                stroke="url(#gaze-beam-grad)"
                strokeWidth={confirmedId ? "2.4" : "1.4"}
                strokeDasharray={confirmedId ? "none" : "4 4"}
                className="transition-all duration-300"
              />
              <circle
                cx="4"
                cy={(scanTargetY / 100) * 120}
                r={confirmedId ? 4.2 : 3}
                fill="#34D399"
                className="transition-all duration-300"
              />
            </svg>

            {/* Optical Sensor Ring */}
            <div className="relative z-10 flex h-28 w-28 items-center justify-center rounded-full border border-[#34D399]/35 bg-[#061814]/90 shadow-[0_0_32px_rgba(52,211,153,0.12)]">
              <span
                aria-hidden="true"
                className={[
                  "absolute inset-0 rounded-full border border-[#34D399]/40",
                  confirmedId ? "animate-ping" : "animate-pulse",
                ].join(" ")}
              />
              <div className="flex h-20 w-20 items-center justify-center rounded-full border border-[#ECEFED]/15 bg-[#09231D]">
                <div className="flex h-11 w-11 items-center justify-center rounded-full border border-[#34D399]/70 bg-[#34D399]/15">
                  <div
                    className={[
                      "h-4 w-4 rounded-full bg-[#34D399] shadow-[0_0_16px_#34D399] transition-transform duration-150",
                      confirmedId ? "scale-125" : "scale-100",
                    ].join(" ")}
                  />
                </div>
              </div>
            </div>

            {/* Live Locked-Target Telemetry Readout */}
            <div className="relative z-10 mt-5 w-full rounded-xl border border-[#ECEFED]/12 bg-[#061814]/90 px-3.5 py-3 text-center font-mono">
              <div className="text-[10px] uppercase tracking-[0.18em] text-[#ECEFED]/45">
                {confirmedId ? "Blink Confirmed" : "Optical Sensor"}
              </div>
              <div className="mt-1 text-sm font-bold tracking-[0.08em] text-[#34D399]">
                LOCK: {activeTile.label.toUpperCase()}
              </div>
              <div className="mt-1.5 flex items-center justify-center gap-3 text-[10px] text-[#ECEFED]/55">
                <span>X {gazeX}</span>
                <span className="text-[#ECEFED]/20">|</span>
                <span>Y {gazeY}</span>
              </div>
            </div>

            <div className="relative z-10 mt-3 flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#ECEFED]/50">
              <span
                className={[
                  "h-1.5 w-1.5 rounded-full",
                  confirmedId ? "bg-[#34D399]" : "bg-[#34D399]/75 animate-pulse",
                ].join(" ")}
              />
              {confirmedId ? "Speaking output" : "Tracking active"}
            </div>
          </div>

          {/* RIGHT: Dot-Matrix Halftone Eye Canvas */}
          <div className="relative flex flex-col items-center justify-center rounded-2xl border border-[#ECEFED]/15 bg-[#04110E]/85 p-4 sm:p-6 lg:min-h-[388px]">
            <div className="mb-2 flex w-full items-center justify-between border-b border-[#ECEFED]/10 pb-3 font-mono text-[11px] uppercase tracking-[0.14em] text-[#ECEFED]/55">
              <span>Retina Vector</span>
              <span className="text-[#34D399]">
                {confirmedId ? "BLINK" : "GAZE"}
              </span>
            </div>

            <div className="flex flex-1 items-center justify-center py-2">
              <HalftoneEyeCanvas
                targetRow={activeTile.row}
                targetCol={activeTile.col}
                blinkSignal={blinkSignal}
                isConfirmed={Boolean(confirmedId)}
              />
            </div>

            <div className="mt-2 flex w-full items-center justify-between border-t border-[#ECEFED]/10 pt-3 font-mono text-[10px] uppercase tracking-[0.12em] text-[#ECEFED]/50">
              <span>Target #{activeTile.code}</span>
              <span>Press B or Tap</span>
            </div>
          </div>
        </div>

        {/* Live Spoken Confirmation Bar */}
        <div
          aria-live="polite"
          className={[
            "mt-6 flex flex-col items-start justify-between gap-3 rounded-2xl border px-5 py-4 transition-colors sm:flex-row sm:items-center",
            confirmedId || isSpeaking
              ? "border-[#34D399]/60 bg-[#34D399]/[0.10]"
              : "border-[#ECEFED]/12 bg-[#04110E]/75",
          ].join(" ")}
        >
          <div className="flex items-center gap-3">
            <span
              className={[
                "flex h-9 w-9 shrink-0 items-center justify-center rounded-full border",
                confirmedId || isSpeaking
                  ? "border-[#34D399] bg-[#34D399] text-[#061814]"
                  : "border-[#34D399]/35 bg-[#34D399]/10 text-[#34D399]",
              ].join(" ")}
            >
              <Volume2 className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#34D399]">
                {confirmedId || isSpeaking ? "Spoken Output" : "Ready to Speak"}
              </div>
              <p className="font-display text-base font-bold text-[#ECEFED] sm:text-lg">
                &ldquo;{spokenMessage}&rdquo;
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => triggerBlinkConfirm(activeTile)}
            className="inline-flex shrink-0 items-center gap-2 rounded-full border border-[#34D399]/40 bg-[#34D399]/10 px-4 py-2 font-sans text-xs font-semibold text-[#34D399] transition hover:bg-[#34D399] hover:text-[#061814]"
          >
            Speak &ldquo;{activeTile.label}&rdquo;
          </button>
        </div>
      </div>
    </section>
  );
}

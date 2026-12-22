"use client";

import { useEffect, useRef, useState } from "react";
import { useTapTalkStore } from "@/store/useTapTalkStore";
import { speakText, stopSpeaking } from "@/lib/speech";
import type { LanguageCode } from "@/types/aac";

const SAMPLE_PHRASE: Record<LanguageCode, string> = {
  en: "Hey, can you help me?",
  te: "దయచేసి నాకు సహాయం చేయండి.",
  hi: "कृपया मेरी मदद करें।",
};

interface Particle {
  // Normalized anchor across the 7 harmonic voice-wave columns or ambient cloud
  x: number;
  y: number;
  baseX: number;
  baseY: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  col: number;
  phase: number;
  isAmbient: boolean;
  tint: "white" | "silver" | "mist";
}

// 7 sculpted harmonic column envelopes (matches the iconic voice-wave silhouette)
const COLUMN_HEIGHTS = [0.22, 0.52, 0.96, 0.62, 0.78, 0.48, 0.22];

function createParticles(): Particle[] {
  const particles: Particle[] = [];

  // Structured small particles forming the 7 shimmering vertical soundwave columns
  COLUMN_HEIGHTS.forEach((env, colIdx) => {
    const colX = (colIdx - 3) * 0.132;
    const count = Math.round(28 + env * 58);

    for (let i = 0; i < count; i++) {
      // Cluster tightly near center of each vertical bar with soft radial scatter
      const u = (Math.random() - 0.5) * 2;
      const spreadX = (Math.random() - 0.5) * 0.056 * (0.55 + env * 0.5);
      const shapedY = Math.sign(u) * Math.pow(Math.abs(u), 0.78) * env * 0.42;

      const r = Math.random();
      const tint: Particle["tint"] =
        r > 0.65 ? "white" : r > 0.2 ? "silver" : "mist";

      particles.push({
        x: colX + spreadX,
        y: shapedY,
        baseX: colX + spreadX,
        baseY: shapedY,
        vx: 0,
        vy: 0,
        size: 0.9 + Math.random() * 2.15,
        alpha: 0.35 + Math.random() * 0.65,
        col: colIdx,
        phase: Math.random() * Math.PI * 2,
        isAmbient: false,
        tint,
      });
    }
  });

  // Fine drifting ambient silver dust orbiting the wave
  for (let i = 0; i < 85; i++) {
    const angle = Math.random() * Math.PI * 2;
    const radiusX = 0.22 + Math.random() * 0.34;
    const radiusY = 0.14 + Math.random() * 0.36;
    const bx = Math.cos(angle) * radiusX;
    const by = Math.sin(angle) * radiusY;

    particles.push({
      x: bx,
      y: by,
      baseX: bx,
      baseY: by,
      vx: 0,
      vy: 0,
      size: 0.65 + Math.random() * 1.35,
      alpha: 0.14 + Math.random() * 0.34,
      col: -1,
      phase: Math.random() * Math.PI * 2,
      isAmbient: true,
      tint: Math.random() > 0.35 ? "silver" : "mist",
    });
  }

  return particles;
}

export function HeroPlayground() {
  const { language, speech } = useTapTalkStore();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const speakingRef = useRef(false);
  const pointerRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => {
    speakingRef.current = speaking;
  }, [speaking]);

  useEffect(() => {
    return () => {
      stopSpeaking();
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReduced =
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    const particles = createParticles();

    let rafId = 0;
    let width = 560;
    let height = 400;
    let energy = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(260, rect.width);
      height = Math.max(240, rect.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const draw = (now: number) => {
      const t = now * 0.001;
      const targetEnergy = speakingRef.current ? 1 : 0;
      energy += (targetEnergy - energy) * 0.08;

      ctx.clearRect(0, 0, width, height);

      const cx = width * 0.5;
      const cy = height * 0.5;
      const scaleX = Math.min(width * 0.92, 540);
      const scaleY = Math.min(height * 0.88, 390);

      // Soft ambient silver core bloom behind particles
      const glowRadius = Math.min(width, height) * (0.36 + energy * 0.08);
      const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, glowRadius);
      glow.addColorStop(0, `rgba(226, 232, 240, ${0.13 + energy * 0.12})`);
      glow.addColorStop(0.55, `rgba(148, 163, 184, ${0.05 + energy * 0.05})`);
      glow.addColorStop(1, "rgba(6, 24, 20, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, glowRadius, 0, Math.PI * 2);
      ctx.fill();

      // Precompute smooth harmonic pulse per column
      const colScale = COLUMN_HEIGHTS.map((_, i) => {
        const speed = prefersReduced ? 0 : 1.7 + energy * 4.4;
        const waveA = Math.sin(t * speed + i * 0.92);
        const waveB = Math.cos(t * (speed * 0.68) - i * 1.15);
        return 0.72 + (0.28 + energy * 0.42) * (0.55 * waveA + 0.45 * waveB);
      });

      const pointer = pointerRef.current;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        let targetX = p.baseX;
        let targetY = p.baseY;

        if (!prefersReduced) {
          if (p.isAmbient) {
            const driftSpeed = 0.25 + energy * 0.55;
            targetX =
              p.baseX + Math.cos(t * driftSpeed + p.phase) * (0.025 + energy * 0.03);
            targetY =
              p.baseY + Math.sin(t * driftSpeed * 1.2 + p.phase) * (0.025 + energy * 0.035);
          } else {
            const amp = colScale[p.col] ?? 1;
            const jitter = 0.008 + energy * 0.02;
            targetX =
              p.baseX + Math.sin(t * (2.1 + energy * 3.8) + p.phase) * jitter;
            targetY =
              p.baseY * amp +
              Math.cos(t * (1.8 + energy * 4.2) + p.phase) * (0.007 + energy * 0.015);
          }
        }

        // Gentle spring return
        p.vx += (targetX - p.x) * 0.09;
        p.vy += (targetY - p.y) * 0.09;

        // Soft pointer repulsion/ripple
        if (pointer.active && !prefersReduced) {
          const px = cx + p.x * scaleX;
          const py = cy + p.y * scaleY;
          const dx = px - pointer.x;
          const dy = py - pointer.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 110 && dist > 1) {
            const force = ((110 - dist) / 110) * 0.014;
            p.vx += (dx / dist) * force;
            p.vy += (dy / dist) * force;
          }
        }

        p.vx *= 0.82;
        p.vy *= 0.82;
        p.x += p.vx;
        p.y += p.vy;

        const screenX = cx + p.x * scaleX;
        const screenY = cy + p.y * scaleY;

        // Depth shimmer
        const shimmer = prefersReduced
          ? 1
          : 0.72 + 0.28 * Math.sin(t * (2.4 + energy * 3.6) + p.phase);
        const alpha = Math.min(1, p.alpha * shimmer * (0.88 + energy * 0.22));
        const radius = p.size * (1 + energy * 0.22);

        const color =
          p.tint === "white"
            ? `rgba(248, 250, 252, ${alpha})`
            : p.tint === "silver"
            ? `rgba(203, 213, 225, ${alpha})`
            : `rgba(148, 163, 184, ${alpha * 0.85})`;

        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(screenX, screenY, radius, 0, Math.PI * 2);
        ctx.fill();

        // Crisp micro-halo on brightest silver particles
        if (!p.isAmbient && p.size > 2.05) {
          ctx.fillStyle = `rgba(241, 245, 249, ${alpha * (0.16 + energy * 0.14)})`;
          ctx.beginPath();
          ctx.arc(screenX, screenY, radius * 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      rafId = window.requestAnimationFrame(draw);
    };

    rafId = window.requestAnimationFrame(draw);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  function handleToggleSpeak() {
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }
    setSpeaking(true);
    speakText(SAMPLE_PHRASE[language], speech, language, () =>
      setSpeaking(false)
    );
  }

  return (
    <div
      id="try-live"
      className="relative flex w-full items-center justify-center"
    >
      <button
        type="button"
        onClick={handleToggleSpeak}
        aria-label={
          speaking
            ? "Stop TapTalk live voice preview"
            : "Tap to play TapTalk live voice preview"
        }
        title={speaking ? "Click to stop" : "Click to hear TapTalk speak"}
        className="group relative h-[320px] w-full max-w-[560px] cursor-pointer rounded-3xl bg-transparent focus-visible:outline-2 focus-visible:outline-mint sm:h-[380px] lg:h-[420px]"
        onPointerMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          pointerRef.current = {
            x: e.clientX - rect.left,
            y: e.clientY - rect.top,
            active: true,
          };
        }}
        onPointerLeave={() => {
          pointerRef.current.active = false;
        }}
      >
        <canvas
          ref={canvasRef}
          className="h-full w-full block"
          aria-hidden="true"
        />
      </button>
    </div>
  );
}

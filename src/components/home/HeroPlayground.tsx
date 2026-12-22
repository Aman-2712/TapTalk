"use client";

import { useEffect, useRef, useState } from "react";
import { useTapTalkStore } from "@/store/useTapTalkStore";
import { speakText, stopSpeaking } from "@/lib/speech";

const WELCOME_PHRASE = "Welcome to TapTalk";
const PARTICLE_COUNT = 1650;

const AMBER_PALETTE = ["#FACC15", "#F59E0B", "#FDE68A", "#EA580C"] as const;
const SILVER_PALETTE = ["#ECEFED", "#CBD5E1", "#94A3B8"] as const;
const ALL_COLORS = [...AMBER_PALETTE, ...SILVER_PALETTE] as const;

interface SphereParticle {
  x: number;
  y: number;
  z: number;
  baseY: number;
  colorIndex: number;
  size: number;
  phase: number;
  twinkleSpeed: number;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function createGlowSprite(hex: string): HTMLCanvasElement {
  const spriteSize = 28;
  const half = spriteSize / 2;
  const canvas = document.createElement("canvas");
  canvas.width = spriteSize;
  canvas.height = spriteSize;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  const [r, g, b] = hexToRgb(hex);
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, `rgba(255, 255, 255, 1)`);
  grad.addColorStop(0.22, `rgba(${r}, ${g}, ${b}, 0.96)`);
  grad.addColorStop(0.5, `rgba(${r}, ${g}, ${b}, 0.36)`);
  grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, spriteSize, spriteSize);
  return canvas;
}

function buildFibonacciSphere(count: number): SphereParticle[] {
  const particles: SphereParticle[] = [];
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));

  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    const y = 1 - t * 2; // +1 (top) to -1 (bottom)
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = goldenAngle * i;

    const x = Math.cos(theta) * r;
    const z = Math.sin(theta) * r;

    // Deterministic pseudo-random seed per particle
    const hash = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
    const rand = hash - Math.floor(hash);
    const hash2 = Math.sin(i * 39.3468 + 11.135) * 24634.6345;
    const rand2 = hash2 - Math.floor(hash2);

    // Smooth hemisphere split: golden-amber top, silver-white bottom
    const seamBand = 0.08;
    const isAmber =
      y > seamBand
        ? true
        : y < -seamBand
          ? false
          : rand < (y + seamBand) / (seamBand * 2);

    let colorIndex: number;
    if (isAmber) {
      if (y > 0.65) {
        colorIndex = rand2 < 0.45 ? 2 : rand2 < 0.85 ? 0 : 1; // bright gold crown
      } else if (y < 0.22) {
        colorIndex = rand2 < 0.35 ? 3 : rand2 < 0.72 ? 1 : 0; // warm ember edge
      } else {
        colorIndex = Math.floor(rand2 * AMBER_PALETTE.length);
      }
    } else {
      const silverOffset = AMBER_PALETTE.length;
      if (y < -0.55) {
        colorIndex = silverOffset + (rand2 < 0.55 ? 0 : 1);
      } else {
        colorIndex = silverOffset + Math.floor(rand2 * SILVER_PALETTE.length);
      }
    }

    particles.push({
      x,
      y,
      z,
      baseY: y,
      colorIndex,
      size: 0.78 + rand * 0.85,
      phase: rand2 * Math.PI * 2,
      twinkleSpeed: 1.1 + rand * 1.4,
    });
  }

  return particles;
}

export function HeroPlayground() {
  const { language, speech } = useTapTalkStore();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLButtonElement | null>(null);

  const [speaking, setSpeaking] = useState(false);
  const speakingRef = useRef(false);
  const pulseStartRef = useRef<number | null>(null);
  const pointerTargetRef = useRef({ x: 0, y: 0 });
  const pointerCurrentRef = useRef({ x: 0, y: 0 });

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
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const sprites = ALL_COLORS.map((hex) => createGlowSprite(hex));
    const particles = buildFibonacciSphere(PARTICLE_COUNT);

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reduceMotion = motionQuery.matches;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId: number | null = null;
    let startTime = performance.now();
    let baseRotationY = 0;

    const handleMotionChange = (e: MediaQueryListEvent) => {
      reduceMotion = e.matches;
      if (reduceMotion) {
        drawFrame(performance.now(), true);
      }
    };
    motionQuery.addEventListener("change", handleMotionChange);

    const resize = () => {
      const rect = container.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (reduceMotion) {
        drawFrame(performance.now(), true);
      }
    };

    const drawFrame = (now: number, isStatic = false) => {
      const elapsed = (now - startTime) * 0.001;

      ctx.clearRect(0, 0, width, height);

      const cx = width / 2;
      const cy = height / 2;
      const radius = Math.min(width, height) * 0.43;

      // Soft ambient hemisphere halo on #061814
      const topGlow = ctx.createRadialGradient(
        cx,
        cy - radius * 0.34,
        radius * 0.05,
        cx,
        cy - radius * 0.25,
        radius * 1.12
      );
      topGlow.addColorStop(0, "rgba(250, 204, 21, 0.22)");
      topGlow.addColorStop(0.45, "rgba(245, 158, 11, 0.08)");
      topGlow.addColorStop(1, "rgba(6, 24, 20, 0)");
      ctx.fillStyle = topGlow;
      ctx.fillRect(0, 0, width, height);

      const bottomGlow = ctx.createRadialGradient(
        cx,
        cy + radius * 0.34,
        radius * 0.05,
        cx,
        cy + radius * 0.25,
        radius * 1.05
      );
      bottomGlow.addColorStop(0, "rgba(236, 239, 237, 0.14)");
      bottomGlow.addColorStop(0.5, "rgba(148, 163, 184, 0.05)");
      bottomGlow.addColorStop(1, "rgba(6, 24, 20, 0)");
      ctx.fillStyle = bottomGlow;
      ctx.fillRect(0, 0, width, height);

      // Smooth pointer parallax damping
      pointerCurrentRef.current.x +=
        (pointerTargetRef.current.x - pointerCurrentRef.current.x) * 0.06;
      pointerCurrentRef.current.y +=
        (pointerTargetRef.current.y - pointerCurrentRef.current.y) * 0.06;

      if (!isStatic) {
        const speed = speakingRef.current ? 0.38 : 0.16;
        baseRotationY = elapsed * speed;
      }

      const rotY = baseRotationY + pointerCurrentRef.current.x * 0.55;
      const rotX = 0.22 + pointerCurrentRef.current.y * 0.32;
      const rotZ = -0.14;

      const cosY = Math.cos(rotY);
      const sinY = Math.sin(rotY);
      const cosX = Math.cos(rotX);
      const sinX = Math.sin(rotX);
      const cosZ = Math.cos(rotZ);
      const sinZ = Math.sin(rotZ);

      // Compute click ripple wave progress
      let pulseAge = -1;
      if (pulseStartRef.current !== null) {
        pulseAge = (now - pulseStartRef.current) * 0.001;
        if (pulseAge > 1.6) {
          pulseStartRef.current = null;
          pulseAge = -1;
        }
      }

      const focalLength = radius * 3.1;
      const baseSpriteDraw = Math.max(7.5, radius * 0.058);

      // Project & depth-sort particles back-to-front
      const projected = new Array<{
        sx: number;
        sy: number;
        z: number;
        size: number;
        alpha: number;
        colorIndex: number;
      }>(particles.length);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        // Subtle organic breathing + click ripple
        let radialScale = 1;
        let energyBoost = 0;

        if (!isStatic) {
          const breath =
            Math.sin(elapsed * 1.4 + p.phase) *
            (speakingRef.current ? 0.032 : 0.01);
          radialScale += breath;
        }

        if (pulseAge >= 0) {
          // Traveling wave from top (+1) to bottom (-1)
          const waveFront = 1.25 - pulseAge * 1.9;
          const dist = Math.abs(p.baseY - waveFront);
          if (dist < 0.38) {
            const bell = Math.cos((dist / 0.38) * (Math.PI / 2));
            const fade = Math.max(0, 1 - pulseAge / 1.6);
            const ripple = bell * bell * fade;
            radialScale += ripple * 0.14;
            energyBoost += ripple * 0.75;
          }
        }

        const px = p.x * radialScale;
        const py = p.y * radialScale;
        const pz = p.z * radialScale;

        // Rotate around Y
        const x1 = px * cosY - pz * sinY;
        const z1 = px * sinY + pz * cosY;

        // Rotate around X (slight forward tilt)
        const y2 = py * cosX - z1 * sinX;
        const z2 = py * sinX + z1 * cosX;

        // Rotate around Z (gentle cinematic lean)
        const x3 = x1 * cosZ - y2 * sinZ;
        const y3 = x1 * sinZ + y2 * cosZ;

        // Note: flip Y so +1 is visually at the top
        const worldX = x3 * radius;
        const worldY = -y3 * radius;
        const worldZ = z2 * radius;

        const perspective = focalLength / (focalLength - worldZ);
        const sx = cx + worldX * perspective;
        const sy = cy + worldY * perspective;

        // Depth cue (0 at back, 1 at front)
        const depth = (z2 + 1) * 0.5;
        const twinkle = isStatic
          ? 0.92
          : 0.8 + 0.2 * Math.sin(elapsed * p.twinkleSpeed + p.phase);

        const alpha = Math.min(
          1,
          (0.14 + Math.pow(depth, 1.45) * 0.86) * twinkle + energyBoost * 0.45
        );
        const drawSize =
          baseSpriteDraw *
          p.size *
          (0.58 + depth * 0.78) *
          (1 + energyBoost * 0.48);

        projected[i] = {
          sx,
          sy,
          z: z2,
          size: drawSize,
          alpha,
          colorIndex: p.colorIndex,
        };
      }

      projected.sort((a, b) => a.z - b.z);

      ctx.save();
      ctx.globalCompositeOperation = "lighter";

      for (let i = 0; i < projected.length; i++) {
        const pt = projected[i];
        if (pt.alpha <= 0.02) continue;
        ctx.globalAlpha = pt.alpha;
        const half = pt.size * 0.5;
        ctx.drawImage(sprites[pt.colorIndex], pt.sx - half, pt.sy - half, pt.size, pt.size);
      }

      ctx.restore();
    };

    const loop = (now: number) => {
      drawFrame(now, false);
      rafId = window.requestAnimationFrame(loop);
    };

    const observer = new ResizeObserver(resize);
    observer.observe(container);
    resize();

    if (reduceMotion) {
      drawFrame(performance.now(), true);
    } else {
      startTime = performance.now();
      rafId = window.requestAnimationFrame(loop);
    }

    return () => {
      observer.disconnect();
      motionQuery.removeEventListener("change", handleMotionChange);
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, []);

  function handlePointerMove(e: React.PointerEvent<HTMLButtonElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    pointerTargetRef.current = { x: nx, y: ny };
  }

  function handlePointerLeave() {
    pointerTargetRef.current = { x: 0, y: 0 };
  }

  function handleClick() {
    pulseStartRef.current = performance.now();
    setSpeaking(true);
    speakText(WELCOME_PHRASE, speech, language, () => {
      setSpeaking(false);
    });
  }

  return (
    <button
      ref={containerRef}
      id="try-live"
      type="button"
      onClick={handleClick}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      aria-label="Interactive 3D particle sphere — click to hear Welcome to TapTalk"
      className="group relative flex min-h-[380px] w-full items-center justify-center overflow-hidden bg-transparent p-0 focus-visible:outline-mint cursor-pointer sm:min-h-[480px] lg:min-h-[540px]"
    >
      <canvas
        ref={canvasRef}
        className="block h-full w-full"
        aria-hidden="true"
      />
    </button>
  );
}

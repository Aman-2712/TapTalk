"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Activity,
  ArrowRight,
  BellRing,
  Check,
  Cpu,
  Crosshair,
  Eye,
  HeartHandshake,
  Sparkles,
  UserCheck,
  X,
} from "lucide-react";

type PillarId = "calibration" | "signal" | "expert" | "alerts";

interface PillarDetail {
  id: PillarId;
  eyebrow: string;
  title: string;
  summary: string;
  howItAdapts: string[];
  whoItHelps: { group: string; benefit: string }[];
  ctaHref: string;
  ctaLabel: string;
}

const PILLAR_DETAILS: Record<PillarId, PillarDetail> = {
  calibration: {
    id: "calibration",
    eyebrow: "01 // Auto-Calibration & Condition Detection",
    title: "How BLINK Learns Your Eyes Automatically",
    summary:
      "During a single 9-point camera check, BLINK measures left & right eyelid openness, iris span, and gaze stability — automatically picking Single-Eye, Squint-Safe, or Head-Pose mode with zero manual guesswork.",
    howItAdapts: [
      "Measures average left & right eye openness across 9 calibration targets + 4 verification points.",
      "Auto-selects Head-Pose Steering if both eyes show dual squint or low openness (< 0.055).",
      "Auto-selects Squint-Safe Dominant Eye when one eye is consistently clearer than the other.",
      "Updates a rolling open-eye baseline in real time so lighting changes never break blink detection.",
    ],
    whoItHelps: [
      {
        group: "Single-Eye & Squint Users",
        benefit: "Tracks only your clearest eye — zero dropout if the other eye squints or rests.",
      },
      {
        group: "Dual-Eye Squint / Paralysis",
        benefit: "Switches seamlessly to smooth nose-tip Head-Pose steering + hold/blink confirm.",
      },
    ],
    ctaHref: "/eye-gaze/calibrate",
    ctaLabel: "Run Auto-Calibration",
  },
  signal: {
    id: "signal",
    eyebrow: "02 // RealEye-Style Signal Stability",
    title: "Stopping Webcam Jitter on Everyday Laptops",
    summary:
      "Standard laptop webcams lack infrared illuminators. BLINK stacks a 5-frame sliding median, dual-stage One-Euro filter, 22px micro-saccade deadzone, and magnetic cell snapping so the cursor glides calmly.",
    howItAdapts: [
      "Runs MediaPipe 478-point FaceLandmarker completely locally via WebAssembly (3.76 MB, zero cloud video).",
      "Normalizes vertical iris offset against fixed eye-corner width instead of fluctuating eyelid height.",
      "Solves mean-centered Ridge-regularized affine mapping with 25% outlier trimming.",
      "Applies gentle 25% magnetic pull toward the locked grid tile center so blinks confirm accurately.",
    ],
    whoItHelps: [
      {
        group: "Motor & Tremor Conditions",
        benefit: "22px deadzone + 450ms lock grace period prevents involuntary micro-tremors from misfiring.",
      },
      {
        group: "Low-Light Home Setups",
        benefit: "Works on regular 720p laptop or phone cameras without expensive eye-tracking hardware.",
      },
    ],
    ctaHref: "/eye-gaze/live",
    ctaLabel: "Open Live Eye-Gaze Studio",
  },
  expert: {
    id: "expert",
    eyebrow: "03 // Adaptive Expert Systems & Vocabulary",
    title: "Personalized Speech & Offline-First AI",
    summary:
      "TapTalk adapts to each person's own needs, emotions, and languages — combining local IndexedDB storage with FastAPI Expert Systems (ES-01 Vision, ES-02 Multilingual ILR, and Safety Verification).",
    howItAdapts: [
      "Add custom emotion or need tiles (e.g., Back Pain, Cold, Call Mom) directly inside your live grid.",
      "Constructs natural sentences in English, Telugu, and Hindi with adjustable speech rate & pitch.",
      "Syncs seamlessly with FastAPI ES-01 / ES-02 when online, and falls back deterministically offline.",
      "Remembers regularly used phrases in Caregiver Studio for 1-tap or 1-blink expression.",
    ],
    whoItHelps: [
      {
        group: "Non-Verbal & Speech Disabilities",
        benefit: "Turns minimal eye or head movement into clear spoken phrases in your native language.",
      },
      {
        group: "Caregivers & Speech Clinics",
        benefit: "Customize vocabulary cards, family photos, and export WHO ATA analytics anytime.",
      },
    ],
    ctaHref: "/studio",
    ctaLabel: "Open Phrases & Studio",
  },
  alerts: {
    id: "alerts",
    eyebrow: "04 // Continuous Caregiver Siren & Shake-to-Stop",
    title: "Never Miss an Essential Need — Day or Night",
    summary:
      "When a user blinks on Help, Pain, Water, Hungry, Medicine, or custom alert tiles, BLINK speaks aloud, sounds an unmistakable Web Audio siren, pops OS notifications, and repeats every 5s or 10s until a caregiver responds.",
    howItAdapts: [
      "Pre-seeded with 4 demo contacts + 2 addable open slots (up to 6 nearby caregivers).",
      "Dedicated lowpass-filtered sawtooth emergency siren & urgent triple-chime via shared AudioContext.",
      "Configurable 5s / 10s auto-repeat loop with live countdown and persistent OS banners.",
      "Physical mobile accelerometer Shake-to-Stop (Instagram-style) or 1-tap 'I'm Responding' calms the alarm.",
    ],
    whoItHelps: [
      {
        group: "Bedridden & Night-Care Users",
        benefit: "Wakes nearby family members reliably without requiring loud vocal effort.",
      },
      {
        group: "Home & Ward Caregivers",
        benefit: "Instant visual & audio confirmation across up to 6 saved numbers until acknowledged.",
      },
    ],
    ctaHref: "/alerts",
    ctaLabel: "Manage Contacts & Alarm",
  },
};

const PILLAR_TABS: { id: PillarId; label: string; icon: typeof Eye }[] = [
  { id: "calibration", label: "Auto-Calibration", icon: Crosshair },
  { id: "signal", label: "Smooth Tracking", icon: Activity },
  { id: "expert", label: "Adaptive AI", icon: Cpu },
  { id: "alerts", label: "Siren & Alerts", icon: BellRing },
];

function TapeTab() {
  return (
    <div
      aria-hidden="true"
      className="mx-auto -mt-6 mb-3 h-5 w-16 rounded-sm border border-[#1E4D40]/60 shadow-sm"
      style={{
        backgroundImage:
          "repeating-linear-gradient(135deg, #1b4d3e 0px, #1b4d3e 5px, #0b2821 5px, #0b2821 10px)",
      }}
    />
  );
}

function CornerFold() {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute bottom-0 right-0 h-5 w-5 bg-gradient-to-tl from-[#061814]/25 via-[#cfd8d5] to-transparent"
      style={{ clipPath: "polygon(100% 0, 0 100%, 100% 100%)" }}
    />
  );
}

export function BlinkArchitectureSection() {
  const [activePillar, setActivePillar] = useState<PillarId | null>(null);

  useEffect(() => {
    if (!activePillar) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActivePillar(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activePillar]);

  const currentDetail = activePillar ? PILLAR_DETAILS[activePillar] : null;

  return (
    <section
      id="blink-engine"
      aria-labelledby="blink-engine-heading"
      className="bg-pine-grid relative overflow-hidden bg-[#061814] py-20 text-[#ECEFED] sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-6 sm:px-10 lg:px-8">
        {/* Top Row: Editorial Intro Left + Card 1 Right */}
        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <h2
              id="blink-engine-heading"
              className="font-display text-4xl font-extrabold tracking-tight text-[#ECEFED] sm:text-5xl"
            >
              Explore BLINK
            </h2>
            <p className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-[#34D399]">
              Adaptive Assistive Intelligence
            </p>
            <p className="max-w-md text-sm leading-relaxed text-[#ECEFED]/75 sm:text-base">
              BLINK is the personal adaptation engine inside TapTalk. Click any
              card or the BLINK core below to inspect every real-world usage,
              adaptation rule, and algorithm right here.
            </p>
            <button
              type="button"
              onClick={() => setActivePillar("calibration")}
              className="inline-flex cursor-pointer items-center gap-1.5 text-sm font-bold text-[#34D399] underline underline-offset-4 hover:brightness-110"
            >
              <span>Inspect how BLINK adapts</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          {/* Card 1: Auto-Calibration */}
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start lg:col-span-7">
            <button
              type="button"
              onClick={() => setActivePillar("calibration")}
              className="group relative w-full max-w-sm rotate-[1.2deg] cursor-pointer rounded-xl bg-[#F4F6F5] p-6 text-left text-[#061814] shadow-2xl transition hover:rotate-0 hover:ring-2 hover:ring-[#34D399]"
            >
              <TapeTab />
              <div className="flex items-center justify-between font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#11362c]/70">
                <span>◎ Auto-Calibration</span>
                <span className="text-[#0b2821]">✓ Verified</span>
              </div>
              <p className="mt-3 font-display text-lg font-extrabold leading-snug text-[#061814]">
                &ldquo;Which eye or movement works best for this user?&rdquo;
              </p>
              <ul className="mt-4 space-y-2 border-t border-[#061814]/10 pt-3 text-xs font-semibold text-[#11362c]">
                <li className="flex items-center gap-2">
                  <Check className="h-3.5 w-3.5 text-[#1b4d3e]" />
                  <span>Single-eye &amp; squint auto-detected</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="h-3.5 w-3.5 text-[#1b4d3e]" />
                  <span>Dual-squint → Head-pose steering</span>
                </li>
              </ul>
              <span className="mt-3 inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase text-[#1b4d3e] group-hover:underline">
                Click to inspect →
              </span>
              <CornerFold />
            </button>

            <p className="max-w-[200px] pt-4 text-xs leading-relaxed text-[#ECEFED]/65">
              BLINK checks eye openness early during calibration and selects the
              safest tracking channel automatically.
            </p>
          </div>
        </div>

        {/* Middle Row: Card 2 (Left) + Centered BLINK Core + Card 3 (Right) */}
        <div className="mt-14 grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          {/* Card 2: Signal Stability */}
          <div className="space-y-3 lg:col-span-4">
            <button
              type="button"
              onClick={() => setActivePillar("signal")}
              className="group relative w-full rotate-[-1.4deg] cursor-pointer rounded-xl bg-[#F4F6F5] p-6 text-left text-[#061814] shadow-2xl transition hover:rotate-0 hover:ring-2 hover:ring-[#34D399]"
            >
              <TapeTab />
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#11362c]/70">
                ✦ Signal Stability
              </p>
              <p className="mt-3 font-display text-lg font-extrabold leading-snug text-[#061814]">
                &ldquo;How do we stop webcam jitter on normal laptops?&rdquo;
              </p>
              <div className="mt-4 space-y-1.5 border-t border-[#061814]/10 pt-3 text-[11px]">
                <div className="flex justify-between gap-2">
                  <span className="font-bold text-[#11362c]/65">FILTER:</span>
                  <span className="font-extrabold text-[#061814]">
                    5-Frame Median + One-Euro
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="font-bold text-[#11362c]/65">CALIBRATION:</span>
                  <span className="font-extrabold text-[#061814]">
                    Mean-Centered Ridge Fit
                  </span>
                </div>
              </div>
              <span className="mt-3 inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase text-[#1b4d3e] group-hover:underline">
                Click to inspect →
              </span>
              <CornerFold />
            </button>
            <p className="text-xs text-[#ECEFED]/65">
              Smooth RealEye-grade cursor lock —{" "}
              <span className="font-bold text-[#ECEFED] underline underline-offset-4">
                zero cloud video upload
              </span>
              .
            </p>
          </div>

          {/* Center Interactive BLINK Emblem */}
          <div className="flex flex-col items-center justify-center py-4 text-center lg:col-span-4">
            <button
              type="button"
              onClick={() => setActivePillar("calibration")}
              className="group cursor-pointer rounded-3xl border border-transparent px-6 py-4 transition hover:border-[#34D399]/35 hover:bg-[#0B2821]/60"
            >
              <p className="font-display text-5xl font-black tracking-[0.18em] text-[#ECEFED] transition group-hover:text-[#34D399] sm:text-6xl">
                BLINK
              </p>
              <p className="mt-2 font-mono text-[11px] font-bold uppercase tracking-[0.22em] text-[#ECEFED]/70">
                Adaptive Assistive Engine
              </p>
              <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-[#1E4D40] bg-[#0B2821] px-4 py-1.5 text-xs font-semibold text-[#ECEFED]/85 group-hover:border-[#34D399]/60">
                <span className="h-2 w-2 rounded-full bg-[#34D399]" />
                <span>Explore all usages &amp; modes</span>
              </div>
            </button>
          </div>

          {/* Card 3: Expert Systems + Multilingual */}
          <div className="space-y-3 lg:col-span-4">
            <button
              type="button"
              onClick={() => setActivePillar("expert")}
              className="group relative w-full rotate-[1.4deg] cursor-pointer rounded-xl bg-[#F4F6F5] p-6 text-left text-[#061814] shadow-2xl transition hover:rotate-0 hover:ring-2 hover:ring-[#34D399]"
            >
              <TapeTab />
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#11362c]/70">
                ↗ Expert Systems Sync
              </p>
              <p className="mt-3 font-display text-lg font-extrabold leading-snug text-[#061814]">
                &ldquo;Speak needs in English, Telugu &amp; Hindi offline or via
                FastAPI.&rdquo;
              </p>
              <p className="mt-3 text-xs leading-relaxed text-[#11362c]/80">
                Backed by ES-01 Vision, ES-02 Multilingual ILR &amp; Safety
                Verification — plus custom user-added emotion tiles.
              </p>
              <p className="mt-3 border-t border-[#061814]/10 pt-2.5 font-mono text-[10px] font-extrabold uppercase tracking-wider text-[#0b2821]">
                Click to inspect →
              </p>
              <CornerFold />
            </button>
            <p className="text-xs text-[#ECEFED]/65">
              Works offline everywhere with{" "}
              <span className="font-bold text-[#ECEFED] underline underline-offset-4">
                adaptive user vocabulary
              </span>
              .
            </p>
          </div>
        </div>

        {/* Bottom Centered Card 4: Continuous Alert Loop */}
        <div className="mt-14 flex flex-col items-center">
          <button
            type="button"
            onClick={() => setActivePillar("alerts")}
            className="group relative w-full max-w-md cursor-pointer rounded-xl bg-[#F4F6F5] p-6 text-left text-[#061814] shadow-2xl transition hover:-translate-y-0.5 hover:ring-2 hover:ring-[#34D399]"
          >
            <TapeTab />
            <div className="flex items-center justify-between font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#11362c]/70">
              <span>Continuous Alert Loop</span>
              <span className="text-[#1b4d3e]">5s / 10s Siren</span>
            </div>
            <p className="mt-3 font-display text-lg font-extrabold leading-snug text-[#061814]">
              &ldquo;Look at a need, blink once — ring 4–6 caregivers until
              Shake-to-Stop.&rdquo;
            </p>
            <div className="mt-4 flex items-center justify-between border-t border-[#061814]/10 pt-3">
              <span className="text-xs font-bold text-[#11362c]/75">
                Dedicated siren + OS popup banner
              </span>
              <span className="inline-flex items-center gap-1 rounded-lg bg-[#061814] px-3 py-1.5 text-xs font-extrabold text-[#34D399]">
                <span>Inspect Alerts</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </div>
            <CornerFold />
          </button>
        </div>
      </div>

      {/* Interactive Home-Screen Modal / Deep-Dive Explorer */}
      {currentDetail && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={currentDetail.title}
          onClick={() => setActivePillar(null)}
          className="fixed inset-0 z-[90] flex items-center justify-center bg-[#061814]/88 p-4 backdrop-blur-md"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-[#1E4D40] bg-[#0B2821] p-6 text-[#ECEFED] shadow-2xl sm:p-8"
          >
            <button
              type="button"
              onClick={() => setActivePillar(null)}
              aria-label="Close BLINK explorer"
              className="absolute right-4 top-4 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl bg-[#123A30] text-[#ECEFED]/80 hover:bg-[#34D399] hover:text-[#061814]"
            >
              <X className="h-4 w-4" />
            </button>

            {/* Quick Pillar Switcher Tabs */}
            <div className="mb-6 flex flex-wrap gap-2 pr-10">
              {PILLAR_TABS.map((tab) => {
                const Icon = tab.icon;
                const active = tab.id === currentDetail.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActivePillar(tab.id)}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-extrabold transition ${
                      active
                        ? "bg-[#34D399] text-[#061814]"
                        : "border border-[#1E4D40] bg-[#061814]/70 text-[#ECEFED]/80 hover:border-[#34D399]/50"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <p className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-[#34D399]">
              {currentDetail.eyebrow}
            </p>
            <h3 className="mt-2 font-display text-2xl font-extrabold text-[#ECEFED] sm:text-3xl">
              {currentDetail.title}
            </h3>
            <p className="mt-2.5 text-sm leading-relaxed text-[#ECEFED]/80">
              {currentDetail.summary}
            </p>

            {/* How It Adapts & Builds */}
            <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-12">
              <div className="space-y-3 rounded-2xl border border-[#1E4D40] bg-[#061814]/70 p-5 md:col-span-7">
                <div className="flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-wider text-[#34D399]">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>How BLINK Adapts &amp; Executes</span>
                </div>
                <ul className="space-y-2.5 text-xs leading-relaxed text-[#ECEFED]/85">
                  {currentDetail.howItAdapts.map((step, i) => (
                    <li key={i} className="flex items-start gap-2.5">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#123A30] font-mono text-[10px] font-bold text-[#34D399]">
                        {i + 1}
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-3 md:col-span-5">
                <div className="flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-wider text-[#34D399]">
                  <HeartHandshake className="h-3.5 w-3.5" />
                  <span>Who It Helps</span>
                </div>
                {currentDetail.whoItHelps.map((u) => (
                  <div
                    key={u.group}
                    className="rounded-2xl border border-[#1E4D40] bg-[#061814]/70 p-4"
                  >
                    <p className="flex items-center gap-1.5 text-xs font-extrabold text-[#34D399]">
                      <UserCheck className="h-3.5 w-3.5" />
                      <span>{u.group}</span>
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[#ECEFED]/75">
                      {u.benefit}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#1E4D40] pt-5">
              <span className="text-xs text-[#ECEFED]/65">
                100% offline-first on your device • Zero cloud video leaves the
                browser
              </span>
              <Link
                href={currentDetail.ctaHref}
                onClick={() => setActivePillar(null)}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#34D399] px-5 text-xs font-extrabold text-[#061814] transition hover:brightness-105"
              >
                <span>{currentDetail.ctaLabel}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

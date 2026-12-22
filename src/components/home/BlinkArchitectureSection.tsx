import Link from "next/link";
import {
  Activity,
  ArrowRight,
  BellRing,
  Cpu,
  Crosshair,
  Eye,
  HeartHandshake,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from "lucide-react";

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Capture",
    desc: "Any laptop or phone camera tracks 478 facial & iris landmarks locally — zero video leaves the device.",
    icon: Eye,
  },
  {
    step: "02",
    title: "Adapt to You",
    desc: "Single-eye blink, single-eye squint, dual-squint head pose, or touch — calibrated to each user's own comfort.",
    icon: UserCheck,
  },
  {
    step: "03",
    title: "Lock & Blink",
    desc: "Dual-stage One-Euro smoothing + micro-saccade lock holds steady on a need until one intentional blink confirms.",
    icon: Crosshair,
  },
  {
    step: "04",
    title: "Speak + Alert",
    desc: "Speaks in English, Telugu, or Hindi instantly and rings 4–6 nearby contacts every 5s/10s until Shake-to-Stop.",
    icon: BellRing,
  },
];

const ADAPTIVE_PROFILES = [
  {
    title: "Single-Eye & Squint",
    desc: "Independent left/right iris & EAR blink channels automatically prioritize the clearer open eye.",
  },
  {
    title: "Dual-Eye Squint / Paralysis",
    desc: "Seamless Head-Pose steering uses nose-tip yaw & pitch with intentional blink or dwell confirmation.",
  },
  {
    title: "Speech & Non-Verbal",
    desc: "Adaptive needs grid & saved regular phrases turn minimal motion into natural spoken sentences.",
  },
  {
    title: "Bedridden & Night Care",
    desc: "Dedicated sawtooth alarm siren + persistent OS banners wake caregivers until they shake to stop.",
  },
];

const ENGINE_MODULES = [
  {
    name: "MediaPipe FaceLandmarker",
    detail: "Local 3.76 MB WASM model running offline at 30 fps for iris, eyelid & head landmarks.",
  },
  {
    name: "Dual One-Euro + Deadzone",
    detail: "Velocity-adaptive smoothing suppresses webcam micro-jitter while staying snappy on eye jumps.",
  },
  {
    name: "Mean-Centered Ridge Fit",
    detail: "9-point calibration with 25% outlier trimming prevents single-corner RGB webcam blow-ups.",
  },
  {
    name: "ES-01 Vision Pipeline",
    detail: "FastAPI frame ingestion, static/dynamic sign classification & confidence gating.",
  },
  {
    name: "ES-02 Multilingual ILR",
    detail: "Grammar validation, ILR building & English / Telugu / Hindi sentence synthesis.",
  },
  {
    name: "Safety & Alert Engine",
    detail: "Verification gates, audit logs, Web Audio alarm loop, OS banners & Shake-to-Stop.",
  },
];

export function BlinkArchitectureSection() {
  return (
    <section
      id="blink-engine"
      aria-labelledby="blink-engine-heading"
      className="bg-pine-grid relative bg-[#061814] py-20 text-[#ECEFED] sm:py-24"
    >
      <div className="mx-auto max-w-7xl space-y-14 px-6 sm:px-10 lg:px-8">
        {/* Header */}
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl space-y-3">
            <span className="inline-flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-[#34D399]">
              <Cpu className="h-4 w-4" />
              Inside The BLINK Engine
            </span>
            <h2
              id="blink-engine-heading"
              className="font-display text-3xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl"
            >
              One adaptable engine built for{" "}
              <span className="text-[#34D399]">every ability.</span>
            </h2>
            <p className="text-sm leading-relaxed text-[#ECEFED]/75 sm:text-base">
              TapTalk isn&apos;t hardcoded to one algorithm. The BLINK software
              clusters perception, calibration, multilingual synthesis, and
              emergency dispatch into modular pipelines that adapt to the person
              using it.
            </p>
          </div>

          <Link
            href="/register"
            className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#34D399] px-6 text-sm font-extrabold text-[#061814] transition hover:brightness-105"
          >
            <span>Open Your Workspace</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {/* 4-Step End-to-End Workflow */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {WORKFLOW_STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="flex flex-col gap-3 rounded-3xl border border-[#1E4D40] bg-[#0B2821]/85 p-6 transition hover:border-[#34D399]/50"
              >
                <div className="flex items-center justify-between">
                  <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#123A30] text-[#34D399]">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="font-mono text-xs font-extrabold text-[#34D399]/75">
                    {item.step}
                  </span>
                </div>
                <h3 className="font-display text-lg font-extrabold text-[#ECEFED]">
                  {item.title}
                </h3>
                <p className="text-xs leading-relaxed text-[#ECEFED]/70">
                  {item.desc}
                </p>
              </div>
            );
          })}
        </div>

        {/* Who It Adapts To + Core Algorithm Stack */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <div className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[#34D399]">
              <HeartHandshake className="h-4 w-4" />
              <span>Adaptive Accessibility Modes</span>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1">
              {ADAPTIVE_PROFILES.map((profile) => (
                <div
                  key={profile.title}
                  className="rounded-2xl border border-[#1E4D40]/80 bg-[#0B2821]/60 px-4 py-3.5"
                >
                  <p className="font-display text-sm font-extrabold text-[#ECEFED]">
                    {profile.title}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#ECEFED]/68">
                    {profile.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-4 lg:col-span-7">
            <div className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[#34D399]">
              <Activity className="h-4 w-4" />
              <span>Algorithms &amp; Expert Systems Saved In BLINK</span>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {ENGINE_MODULES.map((mod) => (
                <div
                  key={mod.name}
                  className="rounded-2xl border border-[#1E4D40] bg-[#0B2821]/85 p-4 transition hover:border-[#34D399]/40"
                >
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 shrink-0 text-[#34D399]" />
                    <h3 className="font-display text-sm font-extrabold text-[#ECEFED]">
                      {mod.name}
                    </h3>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#ECEFED]/68">
                    {mod.detail}
                  </p>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] font-semibold text-[#ECEFED]/65">
              <Sparkles className="h-3.5 w-3.5 text-[#34D399]" />
              <span>
                Offline-first IndexedDB storage + optional FastAPI backend sync
                (ES-01, ES-02, Safety Audit).
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

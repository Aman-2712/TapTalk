"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  ArrowRight,
  BellRing,
  CheckCircle2,
  Cpu,
  Crosshair,
  Eye,
  LayoutGrid,
  Lock,
  RefreshCw,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Wifi,
  WifiOff,
} from "lucide-react";
import { AuthGate } from "@/components/AuthGate";
import { MobilePackPrompt } from "@/components/MobilePackPrompt";
import { Navbar } from "@/components/home/Navbar";
import {
  EXPERT_SYSTEMS_CATALOG,
  checkBackendHealth,
  constructAdaptiveMessage,
  type BackendHealthStatus,
  type CommunicationConstructResult,
} from "@/lib/backendApi";
import { MAX_EMERGENCY_CONTACTS } from "@/lib/alertEngine";
import {
  db,
  ensureDatabaseSeeded,
  getLatestValidEyeGazeProfile,
} from "@/lib/db";
import { useTapTalkStore } from "@/store/useTapTalkStore";
import type { EyeGazeProfile } from "@/types/aac";

const WORKSPACE_MODULES = [
  {
    href: "/board",
    title: "Communicator Board",
    desc: "Daily-needs symbol grid, sentence strip, type-to-speak, dwell & scan voice output with auto emergency alerts.",
    icon: LayoutGrid,
    tag: "Core AAC",
    accent: "bg-pine text-mint",
  },
  {
    href: "/eye-gaze",
    title: "Eye-Gaze Suite",
    desc: "Full MediaPipe FaceLandmarker workflow: intro board, 9-point affine calibration, verification & live gaze dwell.",
    icon: Eye,
    tag: "Live Gaze",
    accent: "bg-pine-2 text-mint",
  },
  {
    href: "/calibration",
    title: "BLINK Squint-Safe Lab",
    desc: "Independent left/right eye Ridge regression, 5-point pixel accuracy test & automatic squint-safe mode picker.",
    icon: Crosshair,
    tag: "BLINK",
    accent: "bg-pine text-mint",
  },
  {
    href: "/alerts",
    title: "Emergency Alerts",
    desc: "4 pre-seeded demo contacts + 2 open slots, configurable 5s/10s repeat chime & mobile Shake-to-Stop.",
    icon: BellRing,
    tag: "Safety",
    accent: "bg-pine-2 text-mint",
  },
  {
    href: "/studio",
    title: "Caregiver Studio",
    desc: "PIN-protected editor for custom cards, family photos, Telugu/Hindi/English phrases & QR backups.",
    icon: Lock,
    tag: "Personalize",
    accent: "bg-pine text-mint",
  },
  {
    href: "/accessibility",
    title: "Accessibility Lab",
    desc: "Tune grid density, interaction mode, dwell/scan timers, speech rate, pitch & offline voice selection.",
    icon: SlidersHorizontal,
    tag: "Adaptive",
    accent: "bg-pine-2 text-mint",
  },
  {
    href: "/analytics",
    title: "WHO ATA Analytics",
    desc: "Track taps-to-message, response latency, top expressed needs & export evaluation CSV reports.",
    icon: Activity,
    tag: "Evaluation",
    accent: "bg-pine text-mint",
  },
];

function DashboardContent() {
  const user = useTapTalkStore((s) => s.user);
  const language = useTapTalkStore((s) => s.language);
  const interactionMode = useTapTalkStore(
    (s) => s.accessibility.interactionMode
  );

  const [cardCount, setCardCount] = useState(0);
  const [logCount, setLogCount] = useState(0);
  const [contactCount, setContactCount] = useState(0);
  const [gazeProfile, setGazeProfile] = useState<EyeGazeProfile | null>(null);
  const [backend, setBackend] = useState<BackendHealthStatus>({
    state: "checking",
    baseUrl: "http://localhost:8000/api/v1",
    checkedAt: "",
  });
  const [probeBusy, setProbeBusy] = useState(false);
  const [probeResult, setProbeResult] =
    useState<CommunicationConstructResult | null>(null);

  const refreshHealth = useCallback(async () => {
    setBackend((prev) => ({ ...prev, state: "checking" }));
    const status = await checkBackendHealth();
    setBackend(status);
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      await ensureDatabaseSeeded();
      const [cards, logs, contacts, profile] = await Promise.all([
        db.cards.count(),
        db.usageLogs.count(),
        db.emergencyContacts.count(),
        getLatestValidEyeGazeProfile(),
      ]);
      if (!active) return;
      setCardCount(cards);
      setLogCount(logs);
      setContactCount(contacts);
      setGazeProfile(profile);
    })();
    void refreshHealth();
    return () => {
      active = false;
    };
  }, [refreshHealth]);

  async function runExpertProbe() {
    setProbeBusy(true);
    try {
      const result = await constructAdaptiveMessage(
        ["I", "need", "water"],
        language,
        false
      );
      setProbeResult(result);
    } finally {
      setProbeBusy(false);
    }
  }

  const roleLabel =
    user?.role === "clinician"
      ? "Speech Therapist / Clinic"
      : user?.role === "caregiver"
      ? "Family Caregiver"
      : "Individual";

  return (
    <div className="min-h-screen bg-cloud text-pine">
      <Navbar />

      <main className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        {/* Command Center Hero */}
        <section className="relative overflow-hidden rounded-3xl bg-pine bg-pine-grid p-6 text-cloud sm:p-9">
          <div className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-mint/10 blur-3xl" />

          <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-2 rounded-full bg-pine-2 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-mint">
                  {roleLabel}
                </span>
                <button
                  type="button"
                  onClick={() => void refreshHealth()}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-cloud/15 bg-pine-2/80 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-cloud/85 transition hover:border-mint/50 hover:text-mint"
                >
                  {backend.state === "online" ? (
                    <>
                      <Wifi className="h-3 w-3 text-mint" />
                      <span>Backend Online • {backend.latencyMs ?? 0}ms</span>
                    </>
                  ) : backend.state === "checking" ? (
                    <>
                      <RefreshCw className="h-3 w-3 animate-spin text-mint" />
                      <span>Checking Expert API</span>
                    </>
                  ) : (
                    <>
                      <WifiOff className="h-3 w-3 text-mint/80" />
                      <span>Offline-First Mode</span>
                    </>
                  )}
                </button>
              </div>

              <h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
                Welcome back,{" "}
                <span className="text-mint">{user?.name || "Friend"}</span>.
              </h1>
              <p className="max-w-2xl text-sm leading-relaxed text-cloud/75 sm:text-base">
                Your unified <strong className="text-cloud">TapTalk — Powered By Blink</strong>{" "}
                command center connects on-device eye-gaze tracking, caregiver emergency alerts,
                and your FastAPI Expert Systems (ES-01 &amp; ES-02) with seamless offline fallback.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/eye-gaze"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-cloud/25 bg-pine-2/80 px-5 text-sm font-bold text-cloud transition hover:border-mint hover:text-mint"
              >
                <Eye className="h-4 w-4" />
                <span>Eye-Gaze Suite</span>
              </Link>
              <Link
                href="/board"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-mint px-5 text-sm font-extrabold text-pine transition hover:brightness-105"
              >
                <span>Open Board</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {/* Live Telemetry Row */}
          <div className="relative mt-8 grid grid-cols-2 gap-4 border-t border-cloud/15 pt-6 lg:grid-cols-4">
            <div className="rounded-2xl bg-pine-2/60 p-4">
              <p className="font-display text-2xl font-extrabold text-mint sm:text-3xl">
                {cardCount}
              </p>
              <p className="mt-1 text-xs font-semibold text-cloud/75">
                Offline Vocab Cards
              </p>
            </div>
            <div className="rounded-2xl bg-pine-2/60 p-4">
              <p className="font-display text-2xl font-extrabold text-mint sm:text-3xl">
                {contactCount}/{MAX_EMERGENCY_CONTACTS}
              </p>
              <p className="mt-1 text-xs font-semibold text-cloud/75">
                Emergency Contacts
              </p>
            </div>
            <div className="rounded-2xl bg-pine-2/60 p-4">
              <p className="font-display text-2xl font-extrabold text-mint sm:text-3xl">
                {gazeProfile ? "Verified" : "Pending"}
              </p>
              <p className="mt-1 text-xs font-semibold text-cloud/75">
                {gazeProfile
                  ? `Mean err ${gazeProfile.verification.meanErrorPx.toFixed(0)}px`
                  : "Eye-Gaze Calibration"}
              </p>
            </div>
            <div className="rounded-2xl bg-pine-2/60 p-4">
              <p className="font-display text-2xl font-extrabold text-mint sm:text-3xl">
                {logCount}
              </p>
              <p className="mt-1 text-xs font-semibold text-cloud/75">
                Logged • {language.toUpperCase()} / {interactionMode}
              </p>
            </div>
          </div>
        </section>

        {/* Core Workspace Modules */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-pine/60">
                Modular Workspace
              </p>
              <h2 className="font-display text-2xl font-extrabold text-pine">
                All TapTalk &amp; Blink Tools
              </h2>
            </div>
            <span className="rounded-full bg-mint/20 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-pine">
              7 Active Modules
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {WORKSPACE_MODULES.map((tool) => {
              const Icon = tool.icon;
              return (
                <Link
                  key={tool.href}
                  href={tool.href}
                  className="group flex flex-col justify-between rounded-3xl border border-cloud-border bg-cloud-card p-6 transition hover:-translate-y-0.5 hover:border-pine/35 hover:shadow-lg"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span
                        className={`flex h-11 w-11 items-center justify-center rounded-2xl ${tool.accent}`}
                      >
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className="rounded-full bg-mint/20 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-pine">
                        {tool.tag}
                      </span>
                    </div>
                    <div>
                      <h3 className="font-display text-lg font-extrabold text-pine">
                        {tool.title}
                      </h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-pine/70">
                        {tool.desc}
                      </p>
                    </div>
                  </div>

                  <span className="mt-6 inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-pine group-hover:text-pine-3">
                    <span>Launch</span>
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </span>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Expert Systems & Backend Integration Hub */}
        <section className="rounded-3xl border border-cloud-border bg-cloud-card p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-4 border-b border-cloud-border pb-6 md:flex-row md:items-center">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <Cpu className="h-5 w-5 text-pine-3" />
                <span className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-pine/60">
                  Adaptive Architecture • FastAPI + Local Engine
                </span>
              </div>
              <h2 className="font-display text-2xl font-extrabold text-pine">
                Expert Systems Pipeline
              </h2>
              <p className="max-w-2xl text-sm text-pine/70">
                Integrated from the backend branch into <code className="rounded bg-cloud px-1.5 py-0.5 text-xs">backend/</code>.
                When FastAPI is running on port 8000, requests route through ES-01, ES-02, and the Safety Engine; otherwise TapTalk runs locally with zero downtime.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => void runExpertProbe()}
                disabled={probeBusy}
                className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl bg-pine px-4 text-xs font-extrabold text-cloud transition hover:bg-pine-2 disabled:opacity-60"
              >
                <Sparkles className="h-3.5 w-3.5 text-mint" />
                <span>{probeBusy ? "Running..." : "Test Expert Bridge"}</span>
              </button>
              <button
                type="button"
                onClick={() => void refreshHealth()}
                className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-cloud-border bg-cloud px-4 text-xs font-bold text-pine transition hover:border-pine"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${
                    backend.state === "checking" ? "animate-spin" : ""
                  }`}
                />
                <span>Ping API</span>
              </button>
            </div>
          </div>

          {probeResult && (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-mint/40 bg-mint/10 px-4 py-3 text-sm text-pine">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-pine-3" />
                <span>
                  Output: <strong>&ldquo;{probeResult.message}&rdquo;</strong>
                </span>
              </div>
              <span className="rounded-full bg-pine px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-mint">
                {probeResult.source === "backend-expert"
                  ? "FastAPI Expert API"
                  : "Local Deterministic Fallback"}
              </span>
            </div>
          )}

          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
            {EXPERT_SYSTEMS_CATALOG.map((es) => (
              <div
                key={es.id}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-cloud-border bg-cloud/70 p-5"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-pine-3">
                      {es.endpoint}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-pine px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-mint">
                      <ShieldCheck className="h-3 w-3" />
                      {backend.state === "online" ? "Synced" : "Fallback Ready"}
                    </span>
                  </div>
                  <h3 className="font-display text-base font-extrabold text-pine">
                    {es.name}
                  </h3>
                  <p className="text-xs leading-relaxed text-pine/70">{es.role}</p>
                </div>

                <div className="space-y-1 border-t border-cloud-border/80 pt-3 font-mono text-[10px] text-pine/60">
                  <p>Module: {es.modulePath}</p>
                  <p>Offline: {es.fallbackMode}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Mobile & Laptop Offline Camera/Blink Pack Downloader */}
        <MobilePackPrompt />
      </main>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <AuthGate toolName="the TapTalk Dashboard">
      <DashboardContent />
    </AuthGate>
  );
}

"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Activity,
  ArrowRight,
  BellRing,
  Crosshair,
  LayoutGrid,
  Lock,
  SlidersHorizontal,
} from "lucide-react";
import { AuthGate } from "@/components/AuthGate";
import { MobilePackPrompt } from "@/components/MobilePackPrompt";
import { Navbar } from "@/components/home/Navbar";
import { db, ensureDatabaseSeeded } from "@/lib/db";
import { useTapTalkStore } from "@/store/useTapTalkStore";

const WORKSPACE_TOOLS = [
  {
    href: "/board",
    title: "Communicator Board",
    desc: "Offline-first symbol grid, sentence strip, type-to-speak, dwell & auto-scan voice output.",
    icon: LayoutGrid,
    tag: "Core AAC",
  },
  {
    href: "/alerts",
    title: "Emergency Alerts & Contacts",
    desc: "Manage 4 demo + 2 custom caregiver numbers, 5s/10s repeat alarm chime & mobile Shake-to-Stop.",
    icon: BellRing,
    tag: "Safety",
  },
  {
    href: "/studio",
    title: "Caregiver Studio",
    desc: "PIN-locked editor to add custom phrases, family photos, multilingual labels & QR backups.",
    icon: Lock,
    tag: "Personalize",
  },
  {
    href: "/accessibility",
    title: "Accessibility & Speech Lab",
    desc: "Tune grid density, interaction mode, dwell/scan timers, speech rate, pitch & offline voice.",
    icon: SlidersHorizontal,
    tag: "Adaptive",
  },
  {
    href: "/calibration",
    title: "Blink Calibration & Accuracy",
    desc: "9-point eye calibration, 5-point pixel accuracy test (mean error & precision) & squint-safe mode auto-select.",
    icon: Crosshair,
    tag: "BLINK",
  },
  {
    href: "/analytics",
    title: "WHO ATA Analytics",
    desc: "Track taps-to-message, response time, top expressed needs & export CSV evaluation reports.",
    icon: Activity,
    tag: "Evaluation",
  },
];

function DashboardContent() {
  const user = useTapTalkStore((s) => s.user);
  const language = useTapTalkStore((s) => s.language);
  const interactionMode = useTapTalkStore((s) => s.accessibility.interactionMode);

  const [cardCount, setCardCount] = useState(0);
  const [logCount, setLogCount] = useState(0);

  useEffect(() => {
    (async () => {
      await ensureDatabaseSeeded();
      const [cards, logs] = await Promise.all([
        db.cards.count(),
        db.usageLogs.count(),
      ]);
      setCardCount(cards);
      setLogCount(logs);
    })();
  }, []);

  const roleLabel =
    user?.role === "clinician"
      ? "Speech Therapist / Clinic"
      : user?.role === "caregiver"
      ? "Family Caregiver"
      : "Individual";

  return (
    <div className="min-h-screen bg-cloud text-pine">
      <Navbar />

      <main className="mx-auto max-w-7xl px-5 py-10 sm:px-8 space-y-10">
        {/* Welcome Banner */}
        <section className="rounded-3xl bg-pine bg-pine-grid p-7 text-cloud sm:p-10">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div className="space-y-2">
              <span className="inline-flex items-center gap-2 rounded-full bg-pine-2 px-3.5 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-mint">
                {roleLabel} • Workspace Active
              </span>
              <h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
                Welcome back,{" "}
                <span className="text-mint">{user?.name || "Friend"}</span>.
              </h1>
              <p className="max-w-xl text-sm leading-relaxed text-cloud/75 sm:text-base">
                All your offline AAC tools live inside your TapTalk — Powered By
                Blink dashboard. Pick a module below to continue.
              </p>
            </div>

            <Link
              href="/board"
              className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-mint px-6 text-sm font-extrabold text-pine transition hover:brightness-105"
            >
              <span>Open Communicator</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {/* Quick Local Workspace Stats */}
          <div className="mt-8 grid grid-cols-2 gap-4 border-t border-cloud/15 pt-6 sm:grid-cols-4">
            <div>
              <p className="font-display text-2xl font-extrabold text-mint">
                {cardCount}
              </p>
              <p className="text-xs font-semibold text-cloud/70">
                Saved Vocab Cards
              </p>
            </div>
            <div>
              <p className="font-display text-2xl font-extrabold text-mint">
                {logCount}
              </p>
              <p className="text-xs font-semibold text-cloud/70">
                Expressions Logged
              </p>
            </div>
            <div>
              <p className="font-display text-2xl font-extrabold uppercase text-mint">
                {language}
              </p>
              <p className="text-xs font-semibold text-cloud/70">
                Active Language
              </p>
            </div>
            <div>
              <p className="font-display text-2xl font-extrabold capitalize text-mint">
                {interactionMode}
              </p>
              <p className="text-xs font-semibold text-cloud/70">
                Input Mode
              </p>
            </div>
          </div>
        </section>

        {/* Mobile & Laptop Offline Camera/Blink Pack Downloader */}
        <MobilePackPrompt />

        {/* 4 Protected Workspace Modules */}
        <section className="space-y-4">
          <h2 className="font-display text-xl font-extrabold text-pine">
            Your TapTalk Workspace
          </h2>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {WORKSPACE_TOOLS.map((tool) => {
              const Icon = tool.icon;
              return (
                <Link
                  key={tool.href}
                  href={tool.href}
                  className="group flex flex-col justify-between rounded-3xl bg-cloud-card p-6 transition hover:-translate-y-0.5 hover:shadow-lg border border-cloud-border"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-pine text-mint">
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className="rounded-full bg-mint/20 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-pine">
                        {tool.tag}
                      </span>
                    </div>
                    <div>
                      <h3 className="font-display text-xl font-extrabold text-pine">
                        {tool.title}
                      </h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-pine/70">
                        {tool.desc}
                      </p>
                    </div>
                  </div>

                  <span className="mt-6 inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-pine group-hover:text-pine-3">
                    <span>Launch Module</span>
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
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

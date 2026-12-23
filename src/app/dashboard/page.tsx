"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  ArrowRight,
  BellRing,
  CheckCircle2,
  Cpu,
  Crosshair,
  Eye,
  Lock,
  Plus,
  RefreshCw,
  Volume2,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";
import {
  AlertDispatchOverlay,
  type ActiveAlertPayload,
} from "@/components/AlertDispatchOverlay";
import { AuthGate } from "@/components/AuthGate";
import { MobilePackPrompt } from "@/components/MobilePackPrompt";
import { Navbar } from "@/components/home/Navbar";
import {
  DEFAULT_REPEAT_SECONDS,
  MAX_EMERGENCY_CONTACTS,
} from "@/lib/alertEngine";
import {
  checkBackendHealth,
  constructAdaptiveMessage,
  type BackendHealthStatus,
  type CommunicationConstructResult,
} from "@/lib/backendApi";
import {
  db,
  ensureDatabaseSeeded,
  getLatestValidEyeGazeProfile,
} from "@/lib/db";
import { speakText } from "@/lib/speech";
import { getLocalizedText } from "@/lib/utils";
import { useTapTalkStore } from "@/store/useTapTalkStore";
import type {
  AACCard,
  EmergencyContact,
  EyeGazeProfile,
} from "@/types/aac";

const REPEAT_STORAGE_KEY = "taptalk-alert-repeat";

const CORE_SPACES = [
  {
    href: "/eye-gaze/live",
    title: "Live Eye-Gaze Studio",
    desc: "Camera left, emotions & needs grid right, single-eye blink & head-pose.",
    icon: Eye,
    badge: "Primary",
  },
  {
    href: "/eye-gaze/calibrate",
    title: "Calibrate Camera",
    desc: "9-point eye & head calibration with verification before live tracking.",
    icon: Crosshair,
    badge: "Setup",
  },
  {
    href: "/alerts",
    title: "Emergency Alerts",
    desc: "Manage 4 demo + 2 custom contacts, 5s/10s repeat siren & Shake-to-Stop.",
    icon: BellRing,
    badge: "Alarm",
  },
  {
    href: "/studio",
    title: "Saved Phrases & Needs",
    desc: "Store regular phrases, family photos, Telugu/Hindi/English labels.",
    icon: Lock,
    badge: "Personal",
  },
  {
    href: "/simulations",
    title: "Simulations",
    desc: "Interactive simulations for Blind Time-to-Speech, Squint, Head-Pose & Caregiver Alerts.",
    icon: Cpu,
    badge: "Lab",
  },
];

function DashboardContent() {
  const user = useTapTalkStore((s) => s.user);
  const language = useTapTalkStore((s) => s.language);
  const speech = useTapTalkStore((s) => s.speech);

  const [cards, setCards] = useState<AACCard[]>([]);
  const [contacts, setContacts] = useState<EmergencyContact[]>([]);
  const [gazeProfile, setGazeProfile] = useState<EyeGazeProfile | null>(null);
  const [repeatSeconds, setRepeatSeconds] = useState<5 | 10>(
    DEFAULT_REPEAT_SECONDS
  );
  const [activeAlert, setActiveAlert] = useState<ActiveAlertPayload | null>(
    null
  );
  const [backend, setBackend] = useState<BackendHealthStatus>({
    state: "checking",
    baseUrl: "http://localhost:8000/api/v1",
    checkedAt: "",
  });
  const [probeBusy, setProbeBusy] = useState(false);
  const [probeResult, setProbeResult] =
    useState<CommunicationConstructResult | null>(null);

  const [showAddNeed, setShowAddNeed] = useState(false);
  const [newLabel, setNewLabel] = useState("");
  const [newEmoji, setNewEmoji] = useState("🫶");
  const [newPhrase, setNewPhrase] = useState("");
  const [newIsAlert, setNewIsAlert] = useState(true);

  const refreshHealth = useCallback(async () => {
    setBackend((prev) => ({ ...prev, state: "checking" }));
    const status = await checkBackendHealth();
    setBackend(status);
  }, []);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(REPEAT_STORAGE_KEY);
      if (saved === "10") setRepeatSeconds(10);
    } catch {
      // ignore storage errors
    }
    let active = true;
    (async () => {
      await ensureDatabaseSeeded();
      const [allCards, allContacts, profile] = await Promise.all([
        db.cards.orderBy("order").toArray(),
        db.emergencyContacts.orderBy("order").toArray(),
        getLatestValidEyeGazeProfile(),
      ]);
      if (!active) return;
      setCards(allCards);
      setContacts(allContacts);
      setGazeProfile(profile);
    })();
    void refreshHealth();
    return () => {
      active = false;
    };
  }, [refreshHealth]);

  async function handleAddNeed() {
    const label = newLabel.trim();
    if (!label) return;
    const card: AACCard = {
      id: `custom-${Date.now()}`,
      categoryId: "quick",
      label: { en: label },
      phrase: { en: newPhrase.trim() || `I need ${label.toLowerCase()}.` },
      emoji: newEmoji.trim() || "🫶",
      order: cards.length + 1,
      usageCount: 0,
      isQuickNeed: newIsAlert,
    };
    await db.cards.put(card);
    setCards((prev) => [...prev, card]);
    setNewLabel("");
    setNewPhrase("");
    setNewEmoji("🫶");
    setNewIsAlert(true);
    setShowAddNeed(false);
  }

  function triggerCard(card: AACCard) {
    const label = getLocalizedText(card.label, language);
    const phrase = getLocalizedText(card.phrase ?? card.label, language);
    speakText(phrase, speech, language);

    const isEmergency = card.id === "need-help" || card.id === "need-pain";
    const lower = card.label.en.toLowerCase();
    const shouldAlert =
      isEmergency ||
      card.isQuickNeed ||
      ["water", "hungry", "food", "medicine", "restroom", "doctor"].some((k) =>
        lower.includes(k)
      );

    if (shouldAlert) {
      setActiveAlert({
        needLabel: label,
        spokenMessage: phrase,
        chimePattern: isEmergency ? "emergency" : "urgent",
        source: "Workspace Grid",
        triggeredAt: Date.now(),
      });
    }
  }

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

  return (
    <div className="min-h-screen bg-cloud text-pine">
      <Navbar />

      <main className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
        {/* Clean Workspace Hero */}
        <section className="relative overflow-hidden rounded-3xl bg-pine bg-pine-grid p-6 text-cloud sm:p-9">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-2 rounded-full bg-pine-2 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-mint">
                  TapTalk — Powered By Blink
                </span>
                <button
                  type="button"
                  onClick={() => void refreshHealth()}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-cloud/15 bg-pine-2/80 px-3 py-1 font-mono text-[10px] font-bold uppercase text-cloud/85 hover:border-mint/50 hover:text-mint"
                >
                  {backend.state === "online" ? (
                    <>
                      <Wifi className="h-3 w-3 text-mint" />
                      <span>Backend Online</span>
                    </>
                  ) : backend.state === "checking" ? (
                    <>
                      <RefreshCw className="h-3 w-3 animate-spin text-mint" />
                      <span>Checking API</span>
                    </>
                  ) : (
                    <>
                      <WifiOff className="h-3 w-3 text-mint/80" />
                      <span>Offline-First</span>
                    </>
                  )}
                </button>
              </div>
              <h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
                Hi, <span className="text-mint">{user?.name || "Friend"}</span>.
                Everything is ready.
              </h1>
              <p className="max-w-xl text-sm leading-relaxed text-cloud/75">
                Start live eye tracking, add your own needs or emotions, manage
                emergency contacts, and test the caregiver alarm siren from one
                simple workspace.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() =>
                  setActiveAlert({
                    needLabel: "Test Alarm",
                    spokenMessage: "I need help right now.",
                    chimePattern: "emergency",
                    source: "Workspace Test",
                    triggeredAt: Date.now(),
                  })
                }
                className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-xl border border-mint/45 bg-pine-2 px-4 text-xs font-extrabold text-mint transition hover:bg-pine-3"
              >
                <BellRing className="h-4 w-4" />
                <span>Test Alarm Siren</span>
              </button>
              <Link
                href={gazeProfile ? "/eye-gaze/live" : "/eye-gaze/calibrate"}
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-mint px-5 text-sm font-extrabold text-pine transition hover:brightness-105"
              >
                <Eye className="h-4 w-4" />
                <span>
                  {gazeProfile ? "Open Live Studio" : "Calibrate Camera"}
                </span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          <div className="mt-7 grid grid-cols-2 gap-3 border-t border-cloud/15 pt-5 sm:grid-cols-4">
            <div className="rounded-2xl bg-pine-2/65 p-3.5">
              <p className="font-display text-xl font-extrabold text-mint">
                {gazeProfile ? "Ready" : "Needed"}
              </p>
              <p className="text-[11px] font-semibold text-cloud/70">
                Camera Calibration
              </p>
            </div>
            <div className="rounded-2xl bg-pine-2/65 p-3.5">
              <p className="font-display text-xl font-extrabold text-mint">
                {cards.length}
              </p>
              <p className="text-[11px] font-semibold text-cloud/70">
                Needs &amp; Emotions
              </p>
            </div>
            <div className="rounded-2xl bg-pine-2/65 p-3.5">
              <p className="font-display text-xl font-extrabold text-mint">
                {contacts.length}/{MAX_EMERGENCY_CONTACTS}
              </p>
              <p className="text-[11px] font-semibold text-cloud/70">
                Emergency Contacts
              </p>
            </div>
            <div className="rounded-2xl bg-pine-2/65 p-3.5">
              <p className="font-display text-xl font-extrabold text-mint">
                {repeatSeconds}s
              </p>
              <p className="text-[11px] font-semibold text-cloud/70">
                Alarm Repeat Loop
              </p>
            </div>
          </div>
        </section>

        {/* Core Spaces */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {CORE_SPACES.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="group flex flex-col justify-between rounded-3xl border border-cloud-border bg-white p-5 transition hover:-translate-y-0.5 hover:border-pine/40 hover:shadow-md"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-pine text-mint">
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="rounded-full bg-mint/20 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-pine">
                      {item.badge}
                    </span>
                  </div>
                  <h2 className="font-display text-lg font-extrabold text-pine">
                    {item.title}
                  </h2>
                  <p className="text-xs leading-relaxed text-pine/70">
                    {item.desc}
                  </p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-extrabold text-pine group-hover:text-pine-3">
                  <span>Open</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                </span>
              </Link>
            );
          })}
        </section>

        {/* Live Needs & Emotions Grid + Add Custom Need */}
        <section className="space-y-4 rounded-3xl border border-cloud-border bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-extrabold text-pine">
                Your Needs &amp; Emotions Grid
              </h2>
              <p className="text-xs text-pine/65">
                Tap any tile to speak immediately (essential needs also ring the
                alarm &amp; notify your {contacts.length} contacts).
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAddNeed((prev) => !prev)}
              className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl bg-mint px-4 text-xs font-extrabold text-pine transition hover:brightness-105"
            >
              <Plus className="h-4 w-4" />
              <span>Add Need / Emotion</span>
            </button>
          </div>

          {showAddNeed && (
            <div className="rounded-2xl border border-mint/60 bg-cloud/70 p-4">
              <div className="mb-3 flex items-center justify-between">
                <span className="font-display text-sm font-extrabold text-pine">
                  New Custom Need / Emotion
                </span>
                <button
                  type="button"
                  onClick={() => setShowAddNeed(false)}
                  className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg bg-white text-pine"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
                <input
                  type="text"
                  value={newEmoji}
                  onChange={(e) => setNewEmoji(e.target.value)}
                  placeholder="🫶"
                  className="rounded-xl border border-cloud-border bg-white px-3 py-2 text-center text-lg sm:col-span-2"
                />
                <input
                  type="text"
                  value={newLabel}
                  onChange={(e) => setNewLabel(e.target.value)}
                  placeholder="Label (e.g., Back Pain, Cold, Call Mom)"
                  className="rounded-xl border border-cloud-border bg-white px-3 py-2 text-sm font-semibold sm:col-span-4"
                />
                <input
                  type="text"
                  value={newPhrase}
                  onChange={(e) => setNewPhrase(e.target.value)}
                  placeholder="Spoken phrase (optional)"
                  className="rounded-xl border border-cloud-border bg-white px-3 py-2 text-sm sm:col-span-4"
                />
                <button
                  type="button"
                  onClick={() => void handleAddNeed()}
                  disabled={!newLabel.trim()}
                  className="cursor-pointer rounded-xl bg-pine px-4 py-2 text-xs font-extrabold text-mint disabled:opacity-40 sm:col-span-2"
                >
                  Save
                </button>
              </div>
              <label className="mt-2.5 inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-pine/75">
                <input
                  type="checkbox"
                  checked={newIsAlert}
                  onChange={(e) => setNewIsAlert(e.target.checked)}
                  className="accent-pine"
                />
                Trigger caregiver alarm when tapped or blinked
              </label>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {cards.slice(0, 12).map((card) => (
              <button
                key={card.id}
                type="button"
                onClick={() => triggerCard(card)}
                className="flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl border border-cloud-border bg-cloud/50 p-4 text-center transition hover:border-pine hover:bg-pine hover:text-cloud"
              >
                <span className="text-3xl">{card.emoji ?? "💬"}</span>
                <span className="font-display text-xs font-extrabold">
                  {getLocalizedText(card.label, language)}
                </span>
              </button>
            ))}
          </div>
        </section>

        {/* Compact Expert Bridge & Secondary Tools Row */}
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-cloud-border bg-white px-6 py-4">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span className="inline-flex items-center gap-1.5 font-extrabold text-pine">
              <Cpu className="h-4 w-4 text-pine-3" />
              Expert API Bridge
            </span>
            <button
              type="button"
              onClick={() => void runExpertProbe()}
              disabled={probeBusy}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-pine px-3 py-1.5 font-bold text-mint disabled:opacity-50"
            >
              <Volume2 className="h-3.5 w-3.5" />
              <span>{probeBusy ? "Testing…" : "Test Expert Bridge"}</span>
            </button>
            {probeResult && (
              <span className="inline-flex items-center gap-1 rounded-full bg-mint/20 px-2.5 py-1 font-semibold text-pine">
                <CheckCircle2 className="h-3.5 w-3.5 text-pine-3" />
                &ldquo;{probeResult.message}&rdquo; ({probeResult.source === "backend-expert" ? "FastAPI Expert API" : "Offline Fallback"})
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs font-bold text-pine/70">
            <Link href="/board" className="hover:text-pine">
              Touch Board
            </Link>
            <Link href="/calibration" className="hover:text-pine">
              Squint Lab
            </Link>
            <Link href="/accessibility" className="hover:text-pine">
              Accessibility
            </Link>
            <Link href="/analytics" className="hover:text-pine">
              Analytics
            </Link>
          </div>
        </section>

        <MobilePackPrompt />
      </main>

      {activeAlert && (
        <AlertDispatchOverlay
          alert={activeAlert}
          contacts={contacts}
          repeatSeconds={repeatSeconds}
          onChangeRepeat={(secs) => {
            setRepeatSeconds(secs);
            try {
              window.localStorage.setItem(REPEAT_STORAGE_KEY, String(secs));
            } catch {
              // ignore storage errors
            }
          }}
          onDismiss={() => setActiveAlert(null)}
        />
      )}
    </div>
  );
}

export default function DashboardPage() {
  return (
    <AuthGate toolName="the TapTalk Workspace">
      <DashboardContent />
    </AuthGate>
  );
}

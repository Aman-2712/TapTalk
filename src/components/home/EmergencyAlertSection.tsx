"use client";

import { useEffect, useRef, useState } from "react";
import {
  BellRing,
  CheckCircle2,
  MapPin,
  Radio,
  ShieldCheck,
  Volume2,
} from "lucide-react";
import { speakText } from "@/lib/speech";
import { useTapTalkStore } from "@/store/useTapTalkStore";
import { cn } from "@/lib/utils";

interface EmergencyContact {
  id: string;
  name: string;
  relation: string;
  distanceM: number;
  initials: string;
  // Relative % coordinates on the circular home-radius radar
  x: number;
  y: number;
}

const EMERGENCY_CONTACTS: EmergencyContact[] = [
  { id: "c1", name: "Amma", relation: "Primary Caregiver", distanceM: 12, initials: "AM", x: 56, y: 40 },
  { id: "c2", name: "Appa", relation: "Family", distanceM: 28, initials: "AP", x: 38, y: 58 },
  { id: "c3", name: "Ananya", relation: "Sister", distanceM: 46, initials: "AN", x: 65, y: 63 },
  { id: "c4", name: "Ravi", relation: "Next-Door Neighbor", distanceM: 85, initials: "RV", x: 26, y: 36 },
  { id: "c5", name: "Nurse Priya", relation: "Home Nurse", distanceM: 118, initials: "NP", x: 76, y: 34 },
  { id: "c6", name: "Dr. Rao", relation: "Family Physician", distanceM: 165, initials: "DR", x: 48, y: 80 },
];

const ALERT_NEEDS = [
  { id: "hunger", label: "Hunger", message: "Alert: I am feeling hungry. Please come help." },
  { id: "water", label: "Water", message: "Alert: I need drinking water please." },
  { id: "pain", label: "Pain", message: "Urgent: I am experiencing pain right now." },
  { id: "medicine", label: "Medicine", message: "Alert: I need my scheduled medicine." },
  { id: "help", label: "Help", message: "Emergency: I need immediate assistance at home." },
];

function playDedicatedAlertChime() {
  if (typeof window === "undefined") return;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return;

  try {
    const ctx = new AudioCtx();
    const notes = [587.33, 880.0, 1174.66]; // D5 -> A5 -> D6 clear calm chime
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.14);
      gain.gain.setValueAtTime(0.001, ctx.currentTime + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + idx * 0.14 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.14 + 0.42);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.14);
      osc.stop(ctx.currentTime + idx * 0.14 + 0.45);
    });
  } catch {
    // Silent fallback if browser blocks autoplay
  }
}

export function EmergencyAlertSection() {
  const { language, speech } = useTapTalkStore();
  const [selectedNeed, setSelectedNeed] = useState(ALERT_NEEDS[0]);
  const [phase, setPhase] = useState<"idle" | "broadcasting" | "accepted">("idle");
  const [notifiedCount, setNotifiedCount] = useState(0);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  function clearTimers() {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }

  function handleSimulateAlert() {
    clearTimers();
    setPhase("broadcasting");
    setNotifiedCount(0);
    playDedicatedAlertChime();

    try {
      speakText(selectedNeed.message, speech, language);
    } catch {
      // Ignore speech restrictions
    }

    // Sequentially notify all 6 saved caregivers inside the home radius
    EMERGENCY_CONTACTS.forEach((_, idx) => {
      const id = window.setTimeout(() => {
        setNotifiedCount(idx + 1);
      }, 220 + idx * 240);
      timersRef.current.push(id);
    });

    // Nearest caregiver (Amma, 12m) accepts the alert
    const acceptId = window.setTimeout(() => {
      setPhase("accepted");
    }, 220 + EMERGENCY_CONTACTS.length * 240 + 450);
    timersRef.current.push(acceptId);
  }

  const nearest = EMERGENCY_CONTACTS[0];

  return (
    <section
      id="alerts"
      aria-labelledby="emergency-alerts-heading"
      className="relative overflow-x-clip bg-cloud py-20 text-pine sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        {/* Section Intro */}
        <div className="mb-14 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl space-y-3">
            <span className="inline-flex items-center gap-2 font-display text-xs font-extrabold uppercase tracking-[0.2em] text-pine/65">
              <Radio className="h-4 w-4 text-pine" />
              Home-Radius Caregiver Alert Network
            </span>
            <h2
              id="emergency-alerts-heading"
              className="font-display text-3xl font-extrabold leading-[1.1] tracking-tight text-pine sm:text-4xl lg:text-[2.75rem]"
            >
              One blink alerts the closest person who can help.
            </h2>
            <p className="max-w-xl text-sm leading-relaxed text-pine/75 sm:text-base">
              Save 5–6 trusted emergency contacts within your home radius. When
              a user blinks on a need like <strong>Hunger</strong>, TapTalk
              broadcasts a message with a{" "}
              <strong>dedicated notification chime</strong> so the nearest
              caregiver responds instantly.
            </p>
          </div>

          <div className="inline-flex items-center gap-2 self-start rounded-full border border-pine/20 bg-pine/5 px-4 py-2 text-xs font-bold text-pine lg:self-auto">
            <ShieldCheck className="h-4 w-4 text-pine" />
            <span>Expert Systems rule hook ready</span>
          </div>
        </div>

        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-12">
          {/* LEFT: Home-Radius Radar Visualization (inspired by Image 7) */}
          <div className="flex flex-col items-center lg:col-span-6">
            <div className="relative aspect-square w-full max-w-[440px] overflow-hidden rounded-full bg-pine p-4 shadow-[0_20px_60px_rgba(6,24,20,0.22)]">
              {/* Subtle radial grid rings */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-full border border-cloud/10"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-[14%] rounded-full border border-dashed border-cloud/15"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-[30%] rounded-full border border-cloud/20"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-[43%] rounded-full border border-mint/35"
              />

              {/* Crosshair axis */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-cloud/10"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-1/2 w-px bg-cloud/10"
              />

              {/* Radius Distance Labels */}
              <span className="pointer-events-none absolute left-1/2 top-[15%] -translate-x-1/2 font-mono text-[9px] font-bold uppercase tracking-widest text-cloud/45">
                200m Radius
              </span>
              <span className="pointer-events-none absolute left-1/2 top-[31%] -translate-x-1/2 font-mono text-[9px] font-bold uppercase tracking-widest text-cloud/45">
                100m
              </span>

              {/* Animated Broadcasting Wave Ring */}
              {phase !== "idle" && (
                <>
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute left-1/2 top-1/2 h-24 w-24 -translate-x-1/2 -translate-y-1/2 animate-ping rounded-full border-2 border-mint/70"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute left-1/2 top-1/2 h-56 w-56 -translate-x-1/2 -translate-y-1/2 rounded-full bg-mint/10 blur-xl"
                  />
                </>
              )}

              {/* Center HOME User Pin */}
              <div className="absolute left-1/2 top-1/2 z-10 -translate-x-1/2 -translate-y-1/2 text-center">
                <div
                  className={cn(
                    "mx-auto flex h-12 w-12 items-center justify-center rounded-full border-2 transition",
                    phase === "idle"
                      ? "border-cloud bg-mint text-pine"
                      : "border-mint bg-cloud text-pine scale-110"
                  )}
                >
                  <MapPin className="h-5 w-5" />
                </div>
                <span className="mt-1 inline-block rounded-full bg-pine/90 px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-widest text-mint">
                  Home
                </span>
              </div>

              {/* 6 Nearby Saved Caregiver Pins */}
              {EMERGENCY_CONTACTS.map((contact, idx) => {
                const isNotified = idx < notifiedCount;
                const isResponder = phase === "accepted" && idx === 0;
                return (
                  <div
                    key={contact.id}
                    className="absolute z-20 -translate-x-1/2 -translate-y-1/2 transition-all duration-300"
                    style={{ left: `${contact.x}%`, top: `${contact.y}%` }}
                    title={`${contact.name} (${contact.distanceM}m)`}
                  >
                    <div
                      className={cn(
                        "flex h-10 w-10 items-center justify-center rounded-full border-2 text-[11px] font-extrabold transition-all",
                        isResponder
                          ? "scale-125 border-cloud bg-mint text-pine shadow-[0_0_24px_rgba(52,211,153,0.9)]"
                          : isNotified
                          ? "scale-110 border-mint bg-cloud text-pine"
                          : "border-cloud/40 bg-pine text-cloud"
                      )}
                    >
                      {contact.initials}
                    </div>
                    <span className="mt-1 block rounded bg-pine/90 px-1.5 py-0.5 text-center font-mono text-[9px] font-bold text-cloud/90 whitespace-nowrap">
                      {contact.name} · {contact.distanceM}m
                    </span>
                  </div>
                );
              })}
            </div>

            <p className="mt-5 text-center font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-pine/60">
              {phase === "idle" && "6 saved contacts inside 200m home radius"}
              {phase === "broadcasting" &&
                `Broadcasting "${selectedNeed.label}" alert… (${notifiedCount}/6 notified)`}
              {phase === "accepted" &&
                `✓ ${nearest.name} (${nearest.distanceM}m away) accepted & coming`}
            </p>
          </div>

          {/* RIGHT: Clean Emergency Contacts List + Live Trigger (inspired by Image 8) */}
          <div className="space-y-6 lg:col-span-6">
            {/* Step A: Pick Need to Simulate */}
            <div className="space-y-2.5">
              <p className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-pine/60">
                1. Choose a blinked need
              </p>
              <div className="flex flex-wrap gap-2">
                {ALERT_NEEDS.map((need) => (
                  <button
                    key={need.id}
                    type="button"
                    onClick={() => {
                      setSelectedNeed(need);
                      setPhase("idle");
                      setNotifiedCount(0);
                    }}
                    className={cn(
                      "rounded-full border px-4 py-2 text-xs font-extrabold transition cursor-pointer",
                      selectedNeed.id === need.id
                        ? "border-pine bg-pine text-cloud"
                        : "border-pine/20 bg-transparent text-pine hover:border-pine"
                    )}
                  >
                    {need.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Step B: 6 Saved Emergency Contacts (clean open rows) */}
            <div className="space-y-2">
              <p className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-pine/60">
                2. Saved emergency contacts (within radius)
              </p>
              <ul className="divide-y divide-pine/15 border-y border-pine/15">
                {EMERGENCY_CONTACTS.map((c, idx) => {
                  const isNotified = idx < notifiedCount;
                  const isResponder = phase === "accepted" && idx === 0;
                  return (
                    <li
                      key={c.id}
                      className={cn(
                        "flex items-center justify-between gap-3 py-3 transition-colors",
                        isResponder && "bg-mint/20 px-3 rounded-xl border-b-0"
                      )}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={cn(
                            "flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-extrabold",
                            isResponder
                              ? "bg-mint text-pine"
                              : isNotified
                              ? "bg-pine text-mint"
                              : "bg-pine/10 text-pine"
                          )}
                        >
                          {c.initials}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-extrabold text-pine">
                            {c.name}
                          </p>
                          <p className="truncate text-xs text-pine/65">
                            {c.relation} · {c.distanceM}m away
                          </p>
                        </div>
                      </div>

                      <span className="shrink-0 font-mono text-[11px] font-bold">
                        {isResponder ? (
                          <span className="inline-flex items-center gap-1 text-pine">
                            <CheckCircle2 className="h-4 w-4 text-pine" />
                            On the way
                          </span>
                        ) : isNotified ? (
                          <span className="inline-flex items-center gap-1 text-pine/80">
                            <BellRing className="h-3.5 w-3.5" />
                            Notified
                          </span>
                        ) : (
                          <span className="text-pine/45">Standby</span>
                        )}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Step C: Trigger Real Chime + Radar Broadcast */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={handleSimulateAlert}
                className="inline-flex h-12 items-center gap-2.5 rounded-full bg-pine px-6 text-sm font-extrabold text-cloud transition hover:opacity-90 cursor-pointer"
              >
                <Volume2 className="h-4 w-4 text-mint" />
                <span>Simulate Blink Alert &amp; Chime</span>
              </button>
              <span className="text-xs font-semibold text-pine/60">
                Plays dedicated chime offline via Web Audio API
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Activity,
  BellRing,
  CheckCircle2,
  Eye,
  MapPin,
  Radio,
  ShieldCheck,
  Sparkles,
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
  etaLabel: string;
  initials: string;
  // Distinct non-overlapping % coordinates around the 200m / 120m / 75m rings
  x: number;
  y: number;
  labelPosition?: "above" | "below";
}

const EMERGENCY_CONTACTS: EmergencyContact[] = [
  {
    id: "c1",
    name: "Amma",
    relation: "Primary Caregiver",
    distanceM: 12,
    etaLabel: "~15s",
    initials: "AM",
    x: 62,
    y: 34,
    labelPosition: "below",
  },
  {
    id: "c2",
    name: "Appa",
    relation: "Family",
    distanceM: 28,
    etaLabel: "~30s",
    initials: "AP",
    x: 30,
    y: 38,
    labelPosition: "below",
  },
  {
    id: "c3",
    name: "Ananya",
    relation: "Sister",
    distanceM: 46,
    etaLabel: "~45s",
    initials: "AN",
    x: 73,
    y: 60,
    labelPosition: "below",
  },
  {
    id: "c4",
    name: "Ravi",
    relation: "Next-Door Neighbor",
    distanceM: 85,
    etaLabel: "~1 min",
    initials: "RV",
    x: 24,
    y: 64,
    labelPosition: "below",
  },
  {
    id: "c5",
    name: "Nurse Priya",
    relation: "Home Nurse",
    distanceM: 118,
    etaLabel: "~2 min",
    initials: "NP",
    x: 46,
    y: 18,
    labelPosition: "below",
  },
  {
    id: "c6",
    name: "Dr. Rao",
    relation: "Family Physician",
    distanceM: 165,
    etaLabel: "~4 min",
    initials: "DR",
    x: 50,
    y: 82,
    labelPosition: "above",
  },
];

const DEMO_PULSE_ALERT = {
  label: "Water",
  message: "Automated alert: I need drinking water please.",
};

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
      gain.gain.exponentialRampToValueAtTime(
        0.18,
        ctx.currentTime + idx * 0.14 + 0.03
      );
      gain.gain.exponentialRampToValueAtTime(
        0.001,
        ctx.currentTime + idx * 0.14 + 0.42
      );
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
  const { language, speech, lastAlertNeed } = useTapTalkStore();
  const [phase, setPhase] = useState<"idle" | "broadcasting" | "accepted">(
    "idle"
  );
  const [notifiedCount, setNotifiedCount] = useState(0);
  const [activeAlert, setActiveAlert] = useState<{
    label: string;
    message: string;
    source: "blink" | "demo";
    triggeredAt: number;
  } | null>(null);

  const timersRef = useRef<number[]>([]);
  const lastHandledRef = useRef<number | null>(
    lastAlertNeed?.triggeredAt ?? null
  );

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const runAlertBroadcast = useCallback(
    (label: string, message: string, source: "blink" | "demo", triggeredAt: number) => {
      clearTimers();
      setActiveAlert({ label, message, source, triggeredAt });
      setPhase("broadcasting");
      setNotifiedCount(0);
      playDedicatedAlertChime();

      try {
        speakText(message, speech, language);
      } catch {
        // Ignore speech restrictions
      }

      // Sequentially notify all 6 saved caregivers inside the home radius
      EMERGENCY_CONTACTS.forEach((_, idx) => {
        const id = window.setTimeout(() => {
          setNotifiedCount(idx + 1);
        }, 200 + idx * 230);
        timersRef.current.push(id);
      });

      // Nearest caregiver (Amma, 12m) accepts the alert
      const acceptId = window.setTimeout(() => {
        setPhase("accepted");
      }, 200 + EMERGENCY_CONTACTS.length * 230 + 420);
      timersRef.current.push(acceptId);
    },
    [clearTimers, language, speech]
  );

  useEffect(() => {
    return () => {
      clearTimers();
    };
  }, [clearTimers]);

  // Automatically trigger radar + chime whenever EyeGazeChannel emits a new blink need
  useEffect(() => {
    if (!lastAlertNeed) return;
    if (lastHandledRef.current === lastAlertNeed.triggeredAt) return;
    lastHandledRef.current = lastAlertNeed.triggeredAt;

    runAlertBroadcast(
      lastAlertNeed.label,
      lastAlertNeed.message,
      "blink",
      lastAlertNeed.triggeredAt
    );
  }, [lastAlertNeed, runAlertBroadcast]);

  function handleDemoPulse() {
    runAlertBroadcast(
      DEMO_PULSE_ALERT.label,
      DEMO_PULSE_ALERT.message,
      "demo",
      Date.now()
    );
  }

  const nearest = EMERGENCY_CONTACTS[0];

  const formattedTime = activeAlert
    ? new Date(activeAlert.triggeredAt).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      })
    : null;

  return (
    <section
      id="alerts"
      aria-labelledby="emergency-alerts-heading"
      className="relative overflow-x-clip bg-[#ECEFED] py-20 text-[#061814] sm:py-24 lg:py-28"
    >
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        {/* Executive Section Header */}
        <div className="mb-14 flex flex-col justify-between gap-6 border-b border-[#061814]/12 pb-8 lg:flex-row lg:items-end">
          <div className="max-w-2xl space-y-3.5">
            <span className="inline-flex items-center gap-2 font-display text-xs font-extrabold uppercase tracking-[0.2em] text-[#1b4d3e]">
              <Radio className="h-4 w-4 text-[#1b4d3e]" />
              Automated Caregiver Escalation
            </span>
            <h2
              id="emergency-alerts-heading"
              className="font-display text-3xl font-extrabold leading-[1.08] tracking-tight text-[#061814] sm:text-4xl lg:text-[2.85rem]"
            >
              One eye blink alerts the closest person instantly.
            </h2>
            <p className="max-w-xl text-sm leading-relaxed text-[#061814]/72 sm:text-base">
              Connected directly to TapTalk&apos;s Eye-Gaze Channel. Every
              confirmed blink automatically dispatches a{" "}
              <strong className="font-semibold text-[#061814]">
                proximity-sorted broadcast
              </strong>{" "}
              with a dedicated offline chime across 6 trusted contacts inside your
              200m home radius.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 self-start lg:self-auto">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#061814]/15 bg-[#f2f4f3] px-4 py-2 text-xs font-bold text-[#061814] shadow-xs">
              <ShieldCheck className="h-4 w-4 text-[#1b4d3e]" />
              <span>Zero manual dispatch</span>
            </div>
            <div className="inline-flex items-center gap-2 rounded-full border border-[#34D399]/50 bg-[#061814] px-4 py-2 text-xs font-bold text-[#ECEFED]">
              <span
                className={cn(
                  "h-2 w-2 rounded-full",
                  phase === "broadcasting"
                    ? "animate-ping bg-[#34D399]"
                    : "bg-[#34D399]"
                )}
              />
              <span>200m Mesh Active</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-14">
          {/* LEFT: Home-Radius Radar Visualization with Rotating Conic-Gradient Sweep */}
          <div className="flex flex-col items-center lg:col-span-6">
            <div className="relative aspect-square w-full max-w-[460px] rounded-full bg-[#061814] p-4 shadow-[0_28px_75px_rgba(6,24,20,0.28)] ring-1 ring-[#1b4d3e]/60">
              {/* Inner clipped surface for sweep & radial tones */}
              <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-full">
                {/* Deep green atmospheric radial base */}
                <div
                  className="absolute inset-0"
                  style={{
                    background:
                      "radial-gradient(circle at center, rgba(27,77,62,0.34) 0%, rgba(17,54,44,0.22) 38%, rgba(11,40,33,0.45) 70%, #061814 100%)",
                  }}
                />

                {/* Rotating Conic-Gradient Radar Sweep */}
                <div
                  className={cn(
                    "absolute inset-0 rounded-full",
                    phase === "broadcasting"
                      ? "animate-[spin_2.4s_linear_infinite]"
                      : "animate-[spin_6.5s_linear_infinite]"
                  )}
                  style={{
                    background:
                      "conic-gradient(from 0deg, transparent 0deg, transparent 255deg, rgba(17,54,44,0.32) 300deg, rgba(52,211,153,0.22) 344deg, rgba(52,211,153,0.68) 359deg, transparent 360deg)",
                  }}
                />

                {/* Subtle grid concentric rings (200m / 120m / 75m) */}
                <div className="absolute inset-[6%] rounded-full border border-[#ECEFED]/14" />
                <div className="absolute inset-[20%] rounded-full border border-dashed border-[#34D399]/22" />
                <div className="absolute inset-[34%] rounded-full border border-[#34D399]/28" />
                <div className="absolute inset-[45%] rounded-full border border-[#34D399]/40" />

                {/* Fine Crosshair Axes */}
                <div className="absolute inset-x-0 top-1/2 h-px bg-[#ECEFED]/10" />
                <div className="absolute inset-y-0 left-1/2 w-px bg-[#ECEFED]/10" />

                {/* Broadcasting Wave Pulse */}
                {phase !== "idle" && (
                  <>
                    <span className="absolute left-1/2 top-1/2 h-28 w-28 -translate-x-1/2 -translate-y-1/2 animate-ping rounded-full border-2 border-[#34D399]/65" />
                    <span className="absolute left-1/2 top-1/2 h-60 w-60 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#34D399]/10 blur-2xl" />
                  </>
                )}
              </div>

              {/* Non-overlapping Distance Ring Labels placed along clear left axis */}
              <span className="pointer-events-none absolute left-[6.5%] top-1/2 -translate-y-1/2 rounded bg-[#061814]/85 px-1.5 py-0.5 font-mono text-[9px] font-bold tracking-wider text-[#ECEFED]/60">
                200m
              </span>
              <span className="pointer-events-none absolute left-[20%] top-1/2 -translate-y-1/2 rounded bg-[#061814]/85 px-1.5 py-0.5 font-mono text-[9px] font-bold tracking-wider text-[#34D399]/75">
                120m
              </span>
              <span className="pointer-events-none absolute left-[34%] top-1/2 -translate-y-1/2 rounded bg-[#061814]/85 px-1.5 py-0.5 font-mono text-[9px] font-bold tracking-wider text-[#34D399]/85">
                75m
              </span>

              {/* Center HOME User Node */}
              <div className="absolute left-1/2 top-1/2 z-10 -translate-x-1/2 -translate-y-1/2 text-center">
                <div
                  className={cn(
                    "mx-auto flex h-12 w-12 items-center justify-center rounded-full border-2 shadow-lg transition-all duration-300",
                    phase === "idle"
                      ? "border-[#ECEFED] bg-[#34D399] text-[#061814] shadow-[0_0_24px_rgba(52,211,153,0.45)]"
                      : "scale-110 border-[#34D399] bg-[#ECEFED] text-[#061814] shadow-[0_0_32px_rgba(52,211,153,0.75)]"
                  )}
                >
                  <MapPin className="h-5 w-5" />
                </div>
                <span className="mt-1 inline-block rounded-full border border-[#34D399]/35 bg-[#061814]/95 px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.18em] text-[#34D399]">
                  Home
                </span>
              </div>

              {/* 6 Saved Caregiver Pins — exact non-overlapping coordinates */}
              {EMERGENCY_CONTACTS.map((contact, idx) => {
                const isNotified = idx < notifiedCount;
                const isResponder = phase === "accepted" && idx === 0;
                const isAbove = contact.labelPosition === "above";

                return (
                  <div
                    key={contact.id}
                    className="absolute z-20 -translate-x-1/2 -translate-y-1/2 transition-all duration-300"
                    style={{ left: `${contact.x}%`, top: `${contact.y}%` }}
                    title={`${contact.name} (${contact.distanceM}m)`}
                  >
                    <div className="relative flex flex-col items-center">
                      {isAbove && (
                        <span
                          className={cn(
                            "pointer-events-none absolute bottom-full mb-1.5 whitespace-nowrap rounded-md border px-1.5 py-0.5 font-mono text-[9px] font-bold backdrop-blur-sm transition-colors",
                            isResponder
                              ? "border-[#34D399] bg-[#34D399] text-[#061814]"
                              : isNotified
                              ? "border-[#34D399]/60 bg-[#0b2821]/95 text-[#ECEFED]"
                              : "border-[#ECEFED]/15 bg-[#061814]/90 text-[#ECEFED]/85"
                          )}
                        >
                          {contact.name} ({contact.distanceM}m)
                        </span>
                      )}

                      <div
                        className={cn(
                          "flex h-9 w-9 items-center justify-center rounded-full border-2 text-[10px] font-extrabold transition-all duration-300 sm:h-10 sm:w-10 sm:text-[11px]",
                          isResponder
                            ? "scale-125 border-[#ECEFED] bg-[#34D399] text-[#061814] shadow-[0_0_26px_rgba(52,211,153,0.95)]"
                            : isNotified
                            ? "scale-110 border-[#34D399] bg-[#ECEFED] text-[#061814] shadow-[0_0_14px_rgba(52,211,153,0.45)]"
                            : "border-[#34D399]/45 bg-[#11362c] text-[#ECEFED]"
                        )}
                      >
                        {contact.initials}
                      </div>

                      {!isAbove && (
                        <span
                          className={cn(
                            "pointer-events-none absolute top-full mt-1.5 whitespace-nowrap rounded-md border px-1.5 py-0.5 font-mono text-[9px] font-bold backdrop-blur-sm transition-colors",
                            isResponder
                              ? "border-[#34D399] bg-[#34D399] text-[#061814]"
                              : isNotified
                              ? "border-[#34D399]/60 bg-[#0b2821]/95 text-[#ECEFED]"
                              : "border-[#ECEFED]/15 bg-[#061814]/90 text-[#ECEFED]/85"
                          )}
                        >
                          {contact.name} ({contact.distanceM}m)
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Subtle Radar Telemetry Footer */}
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3 text-center font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[#061814]/65">
              {phase === "idle" && (
                <span>
                  6 trusted caregivers on standby within 200m radius
                </span>
              )}
              {phase === "broadcasting" && activeAlert && (
                <span className="inline-flex items-center gap-2 text-[#1b4d3e]">
                  <Activity className="h-3.5 w-3.5 animate-pulse text-[#1b4d3e]" />
                  Broadcasting &ldquo;{activeAlert.label}&rdquo; · {notifiedCount}/6
                  reached
                </span>
              )}
              {phase === "accepted" && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#061814] px-3.5 py-1 text-[#34D399]">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {nearest.name} ({nearest.distanceM}m) accepted &amp; en route
                </span>
              )}
            </div>
          </div>

          {/* RIGHT: Live Automated Trigger Readout + Proximity Contact Roster */}
          <div className="space-y-6 lg:col-span-6">
            {/* Live Auto-Received Blink Trigger Status Card */}
            <div className="overflow-hidden rounded-2xl border border-[#1b4d3e]/25 bg-[#061814] text-[#ECEFED] shadow-[0_18px_45px_rgba(6,24,20,0.16)]">
              <div className="flex items-center justify-between border-b border-[#ECEFED]/10 bg-[#0b2821] px-5 py-3">
                <span className="inline-flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#34D399]">
                  <Eye className="h-3.5 w-3.5" />
                  Live Eye-Blink Signal Feed
                </span>
                <span
                  className={cn(
                    "rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider",
                    phase === "broadcasting"
                      ? "bg-[#34D399] text-[#061814]"
                      : phase === "accepted"
                      ? "bg-[#1b4d3e] text-[#34D399]"
                      : "bg-[#11362c] text-[#ECEFED]/70"
                  )}
                >
                  {phase === "idle"
                    ? "Listening"
                    : phase === "broadcasting"
                    ? "Dispatching"
                    : "Accepted"}
                </span>
              </div>

              <div className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
                <div className="min-w-0 space-y-1">
                  <p className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#ECEFED]/55">
                    Last blinked need received automatically
                  </p>
                  {activeAlert ? (
                    <>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display text-lg font-extrabold text-[#34D399]">
                          {activeAlert.label}
                        </span>
                        <span className="rounded bg-[#11362c] px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-[#ECEFED]/80">
                          {activeAlert.source === "blink"
                            ? "Eye-Gaze Trigger"
                            : "Demo Pulse"}
                        </span>
                        {formattedTime && (
                          <span className="font-mono text-[10px] text-[#ECEFED]/50">
                            {formattedTime}
                          </span>
                        )}
                      </div>
                      <p className="truncate text-xs text-[#ECEFED]/75 sm:text-sm">
                        &ldquo;{activeAlert.message}&rdquo;
                      </p>
                    </>
                  ) : (
                    <p className="text-sm font-semibold text-[#ECEFED]/85">
                      Waiting for eye-blink trigger (or run demo pulse)
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleDemoPulse}
                  className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-[#34D399] px-5 text-xs font-extrabold text-[#061814] shadow-[0_6px_20px_rgba(52,211,153,0.28)] transition hover:bg-[#4ade80] active:scale-[0.98] cursor-pointer"
                >
                  <Volume2 className="h-4 w-4" />
                  <span>Trigger Automated Demo Alert</span>
                </button>
              </div>
            </div>

            {/* Ranked Proximity Contact List */}
            <div className="overflow-hidden rounded-2xl border border-[#061814]/12 bg-[#f2f4f3]">
              <div className="flex items-center justify-between border-b border-[#061814]/10 px-5 py-3.5">
                <p className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-[#061814]/65">
                  Proximity-Ranked Caregivers (6 Saved)
                </p>
                <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold text-[#1b4d3e]">
                  <Sparkles className="h-3 w-3" />
                  Nearest responds first
                </span>
              </div>

              <ul className="divide-y divide-[#061814]/10">
                {EMERGENCY_CONTACTS.map((c, idx) => {
                  const isNotified = idx < notifiedCount;
                  const isResponder = phase === "accepted" && idx === 0;

                  return (
                    <li
                      key={c.id}
                      className={cn(
                        "flex items-center justify-between gap-3 px-5 py-3.5 transition-colors duration-300",
                        isResponder
                          ? "bg-[#061814] text-[#ECEFED]"
                          : isNotified
                          ? "bg-[#34D399]/12 text-[#061814]"
                          : "hover:bg-[#061814]/[0.03]"
                      )}
                    >
                      <div className="flex min-w-0 items-center gap-3.5">
                        <span
                          className={cn(
                            "flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-extrabold transition-colors",
                            isResponder
                              ? "bg-[#34D399] text-[#061814]"
                              : isNotified
                              ? "bg-[#061814] text-[#34D399]"
                              : "bg-[#061814]/10 text-[#061814]"
                          )}
                        >
                          {c.initials}
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p
                              className={cn(
                                "truncate text-sm font-extrabold",
                                isResponder ? "text-[#ECEFED]" : "text-[#061814]"
                              )}
                            >
                              {c.name}
                            </p>
                            {idx === 0 && (
                              <span
                                className={cn(
                                  "rounded px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider",
                                  isResponder
                                    ? "bg-[#34D399]/20 text-[#34D399]"
                                    : "bg-[#1b4d3e]/12 text-[#1b4d3e]"
                                )}
                              >
                                Closest
                              </span>
                            )}
                          </div>
                          <p
                            className={cn(
                              "truncate text-xs",
                              isResponder
                                ? "text-[#ECEFED]/70"
                                : "text-[#061814]/62"
                            )}
                          >
                            {c.relation} · {c.distanceM}m · ETA {c.etaLabel}
                          </p>
                        </div>
                      </div>

                      <span className="shrink-0 font-mono text-[11px] font-bold">
                        {isResponder ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#34D399] px-2.5 py-1 text-[10px] text-[#061814]">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            On the way
                          </span>
                        ) : isNotified ? (
                          <span className="inline-flex items-center gap-1 text-[#1b4d3e]">
                            <BellRing className="h-3.5 w-3.5" />
                            Notified
                          </span>
                        ) : (
                          <span className="text-[#061814]/40">Standby</span>
                        )}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>

            <p className="text-xs font-medium text-[#061814]/58">
              Plays a dedicated three-tone Web Audio chime offline — works even
              when cloud messaging is unreachable.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Activity,
  BellRing,
  CheckCircle2,
  Compass,
  Eye,
  EyeOff,
  Headphones,
  Play,
  RotateCcw,
  ShieldAlert,
  Smartphone,
  SkipForward,
  Volume2,
  VolumeX,
} from "lucide-react";
import { AuthGate } from "@/components/AuthGate";
import { Navbar } from "@/components/home/Navbar";
import {
  playAlertChime,
  stopAlertChime,
  subscribeShakeToStop,
  triggerHaptic,
} from "@/lib/alertEngine";
import { speakText, stopSpeaking } from "@/lib/speech";
import { cn, getLocalizedText } from "@/lib/utils";
import { useTapTalkStore } from "@/store/useTapTalkStore";
import type { LanguageCode, LocalizedText } from "@/types/aac";

/* -------------------------------------------------------------------------- */
/* Shared Constants & Types                                                   */
/* -------------------------------------------------------------------------- */

const SIM_LANGUAGES: { code: LanguageCode; label: string; native: string }[] = [
  { code: "en", label: "EN", native: "English" },
  { code: "te", label: "TE", native: "తెలుగు" },
  { code: "hi", label: "HI", native: "हिन्दी" },
  { code: "ta", label: "TA", native: "தமிழ்" },
  { code: "es", label: "ES", native: "Español" },
];

const BINOCULAR_TILES: readonly {
  id: string;
  label: LocalizedText;
  phrase: LocalizedText;
}[] = [
  {
    id: "water",
    label: { en: "Water", te: "నీరు", hi: "पानी", ta: "தண்ணீர்", es: "Agua" },
    phrase: {
      en: "I need a glass of water please.",
      te: "నాకు ఒక గ్లాసు నీరు కావాలి.",
      hi: "मुझे कृपया एक गिलास पानी चाहिए।",
      ta: "எனக்கு ஒரு கிளாஸ் தண்ணீர் வேண்டும்.",
      es: "Necesito un vaso de agua por favor.",
    },
  },
  {
    id: "pain",
    label: { en: "Pain Relief", te: "నొప్పి నివారణ", hi: "दर्द राहत", ta: "வலி நிவாரணம்", es: "Alivio del Dolor" },
    phrase: {
      en: "I am experiencing pain. Please check on me.",
      te: "నాకు నొప్పిగా ఉంది. దయచేసి చూడండి.",
      hi: "मुझे दर्द हो रहा है। कृपया मुझे देखें।",
      ta: "எனக்கு வலிக்கிறது. தயவுசெய்து கவனிக்கவும்.",
      es: "Tengo dolor. Por favor revísame.",
    },
  },
  {
    id: "pillow",
    label: { en: "Adjust Pillow", te: "దిండు సరిచేయండి", hi: "तकिया ठीक करें", ta: "தலையணை சரி செய்", es: "Ajustar Almohada" },
    phrase: {
      en: "Could you please adjust my pillow?",
      te: "దయచేసి నా దిండును సరిచేస్తారా?",
      hi: "क्या आप कृपया मेरा तकिया ठीक कर देंगे?",
      ta: "தயவுசெய்து என் தலையணையை சரி செய்யுங்கள்.",
      es: "¿Podrías ajustar mi almohada por favor?",
    },
  },
  {
    id: "nurse",
    label: { en: "Call Nurse", te: "నర్సును పిలవండి", hi: "नर्स को बुलाएं", ta: "நர்ஸை அழைக்கவும்", es: "Llamar Enfermera" },
    phrase: {
      en: "Please call the nurse right away.",
      te: "దయచేసి వెంటనే నర్సును పిలవండి.",
      hi: "कृपया तुरंत नर्स को बुलाएं।",
      ta: "தயவுசெய்து உடனே நர்ஸை அழைக்கவும்.",
      es: "Por favor llama a la enfermera ahora.",
    },
  },
];

const HEAD_POSE_QUADRANTS: readonly {
  id: string;
  direction: string;
  label: LocalizedText;
  phrase: LocalizedText;
  yaw: number;
  pitch: number;
}[] = [
  {
    id: "top",
    direction: "Up",
    label: { en: "Pain", te: "నొప్పి", hi: "दर्द", ta: "வலி", es: "Dolor" },
    phrase: {
      en: "I am in pain. Please help.",
      te: "నాకు నొప్పిగా ఉంది. దయచేసి సహాయం చేయండి.",
      hi: "मुझे दर्द है। कृपया मदद करें।",
      ta: "எனக்கு வலிக்கிறது. தயவுசெய்து உதவுங்கள்.",
      es: "Tengo dolor. Por favor ayuda.",
    },
    yaw: 0,
    pitch: -14,
  },
  {
    id: "right",
    direction: "Right",
    label: { en: "Water", te: "నీరు", hi: "पानी", ta: "தண்ணீர்", es: "Agua" },
    phrase: {
      en: "I would like some water.",
      te: "నాకు కొంచెం నీరు కావాలి.",
      hi: "मुझे थोड़ा पानी चाहिए।",
      ta: "எனக்கு கொஞ்சம் தண்ணீர் வேண்டும்.",
      es: "Me gustaría un poco de agua.",
    },
    yaw: 16,
    pitch: 0,
  },
  {
    id: "bottom",
    direction: "Down",
    label: { en: "Rest", te: "విశ్రాంతి", hi: "आराम", ta: "ஓய்வு", es: "Descanso" },
    phrase: {
      en: "I want to rest now.",
      te: "నేను ఇప్పుడు విశ్రాంతి తీసుకోవాలి.",
      hi: "मैं अब आराम करना चाहता हूँ।",
      ta: "நான் இப்போது ஓய்வெடுக்க விரும்புகிறேன்.",
      es: "Quiero descansar ahora.",
    },
    yaw: 0,
    pitch: 14,
  },
  {
    id: "left",
    direction: "Left",
    label: { en: "Call Family", te: "కుటుంబాన్ని పిలవండి", hi: "परिवार को बुलाएं", ta: "குடும்பத்தை அழை", es: "Llamar Familia" },
    phrase: {
      en: "Please call my family.",
      te: "దయచేసి మా కుటుంబానికి కాల్ చేయండి.",
      hi: "कृपया मेरे परिवार को कॉल करें।",
      ta: "தயவுசெய்து என் குடும்பத்தை அழைக்கவும்.",
      es: "Por favor llama a mi familia.",
    },
    yaw: -16,
    pitch: 0,
  },
];

const BLIND_OPTIONS: readonly {
  id: string;
  number: number;
  label: LocalizedText;
}[] = [
  { id: "water", number: 1, label: { en: "Water", te: "నీరు", hi: "पानी", ta: "தண்ணீர்", es: "Agua" } },
  { id: "food", number: 2, label: { en: "Food", te: "ఆహారం", hi: "खाना", ta: "உணவு", es: "Comida" } },
  { id: "medicine", number: 3, label: { en: "Medicine", te: "మందులు", hi: "दवाई", ta: "மருந்து", es: "Medicina" } },
  { id: "help", number: 4, label: { en: "Help", te: "సహాయం", hi: "मदद", ta: "உதவி", es: "Ayuda" } },
];

const BLIND_COUNTDOWN_SECONDS = 4;

/* -------------------------------------------------------------------------- */
/* Simulation 1: Binocular Non-Verbal (Eye-Gaze + Blink-to-Speak)             */
/* -------------------------------------------------------------------------- */

function BinocularSimulation({
  onSpeak,
  language,
}: {
  onSpeak: (text: string, onEnd?: () => void) => void;
  language: LanguageCode;
}) {
  const [running, setRunning] = useState(false);
  const [focusIdx, setFocusIdx] = useState(0);
  const [phase, setPhase] = useState<"idle" | "gaze" | "blink" | "spoken">("idle");
  const [leftEar, setLeftEar] = useState(0.92);
  const [rightEar, setRightEar] = useState(0.91);
  const [lastSpoken, setLastSpoken] = useState<string | null>(null);
  const stepCountRef = useRef(0);
  const focusIdxRef = useRef(0);
  const phaseRef = useRef<"idle" | "gaze" | "blink" | "spoken">("idle");

  const performStep = useCallback(() => {
    const step = stepCountRef.current % 3;
    stepCountRef.current += 1;

    if (step === 0) {
      const nextIdx =
        phaseRef.current === "idle"
          ? 0
          : (focusIdxRef.current + 1) % BINOCULAR_TILES.length;
      focusIdxRef.current = nextIdx;
      phaseRef.current = "gaze";
      setFocusIdx(nextIdx);
      setPhase("gaze");
      setLeftEar(0.93);
      setRightEar(0.92);
    } else if (step === 1) {
      phaseRef.current = "blink";
      setPhase("blink");
      setLeftEar(0.11);
      setRightEar(0.12);
    } else {
      phaseRef.current = "spoken";
      setPhase("spoken");
      setLeftEar(0.91);
      setRightEar(0.9);
      const tile = BINOCULAR_TILES[focusIdxRef.current];
      const spoken = getLocalizedText(tile.phrase, language);
      setLastSpoken(spoken);
      playAlertChime("soft");
      onSpeak(spoken);
    }
  }, [language, onSpeak]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      performStep();
    }, 1150);
    return () => window.clearInterval(id);
  }, [running, performStep]);

  function handleReset() {
    setRunning(false);
    stepCountRef.current = 0;
    focusIdxRef.current = 0;
    phaseRef.current = "idle";
    setFocusIdx(0);
    setPhase("idle");
    setLeftEar(0.92);
    setRightEar(0.91);
    setLastSpoken(null);
    stopSpeaking();
    stopAlertChime();
  }

  function handleTileBlink(idx: number) {
    focusIdxRef.current = idx;
    phaseRef.current = "spoken";
    setFocusIdx(idx);
    setPhase("spoken");
    setLeftEar(0.12);
    setRightEar(0.12);
    const tile = BINOCULAR_TILES[idx];
    const spoken = getLocalizedText(tile.phrase, language);
    setLastSpoken(spoken);
    playAlertChime("soft");
    onSpeak(spoken);
    window.setTimeout(() => {
      setLeftEar(0.92);
      setRightEar(0.91);
    }, 280);
  }

  return (
    <section className="rounded-3xl border border-cloud-border bg-cloud-card p-6 shadow-sm sm:p-7">
      <div className="flex flex-col justify-between gap-4 border-b border-cloud-border pb-5 lg:flex-row lg:items-center">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-pine px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-mint">
              <Eye className="h-3 w-3" />
              Simulation 01
            </span>
            <span className="rounded-full bg-mint-soft px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-pine">
              Binocular Gaze + Blink
            </span>
          </div>
          <h2 className="font-display text-xl font-extrabold text-pine sm:text-2xl">
            Binocular Non-Verbal (Eye-Gaze + Blink-to-Speak)
          </h2>
          <p className="text-sm text-pine/72">
            Tracks both eyes across AAC tiles and triggers speech when an intentional
            280ms blink confirms the focused need.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setRunning((r) => !r)}
            className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl bg-pine px-4 text-xs font-extrabold text-mint transition hover:bg-pine-1"
          >
            <Play className="h-3.5 w-3.5" />
            <span>{running ? "Pause" : "Start"}</span>
          </button>
          <button
            type="button"
            onClick={performStep}
            className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-cloud-border bg-cloud px-4 text-xs font-bold text-pine transition hover:border-mint"
          >
            <SkipForward className="h-3.5 w-3.5" />
            <span>Step</span>
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-cloud-border bg-cloud px-3.5 text-xs font-bold text-pine/80 transition hover:text-pine"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-12">
        <div className="grid grid-cols-2 gap-3 lg:col-span-7">
          {BINOCULAR_TILES.map((tile, idx) => {
            const focused = focusIdx === idx && phase !== "idle";
            const confirmed = focused && (phase === "blink" || phase === "spoken");
            return (
              <button
                key={tile.id}
                type="button"
                onClick={() => handleTileBlink(idx)}
                className={cn(
                  "flex flex-col items-start justify-between rounded-2xl border-2 p-4 text-left transition",
                  confirmed
                    ? "border-mint bg-pine text-cloud shadow-lg"
                    : focused
                      ? "border-mint bg-mint-soft/60 text-pine"
                      : "border-cloud-border bg-cloud text-pine hover:border-pine/30"
                )}
              >
                <div className="flex w-full items-center justify-between">
                  <span
                    className={cn(
                      "font-mono text-[10px] font-bold uppercase tracking-wider",
                      confirmed ? "text-mint" : "text-pine/55"
                    )}
                  >
                    {confirmed ? "Blink Confirmed" : focused ? "Gaze Locked" : "Tile " + (idx + 1)}
                  </span>
                  <Volume2
                    className={cn("h-4 w-4", confirmed ? "text-mint" : "text-pine/40")}
                  />
                </div>
                <p className="mt-3 font-display text-lg font-extrabold">
                  {getLocalizedText(tile.label, language)}
                </p>
                <p
                  className={cn(
                    "mt-1 text-xs",
                    confirmed ? "text-cloud/80" : "text-pine/65"
                  )}
                >
                  Tap to simulate blink
                </p>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col justify-between rounded-2xl bg-pine p-5 text-cloud lg:col-span-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-mint">
                Live Blink Telemetry
              </span>
              <span className="rounded-full bg-pine-2 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-cloud/80">
                {phase.toUpperCase()}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-pine-1 p-3">
                <p className="font-mono text-[10px] uppercase text-cloud/60">Left EAR</p>
                <p className="mt-1 font-mono text-xl font-bold text-mint">
                  {leftEar.toFixed(2)}
                </p>
              </div>
              <div className="rounded-xl bg-pine-1 p-3">
                <p className="font-mono text-[10px] uppercase text-cloud/60">Right EAR</p>
                <p className="mt-1 font-mono text-xl font-bold text-mint">
                  {rightEar.toFixed(2)}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-4 rounded-xl border border-cloud/10 bg-pine-1 p-3.5">
            <p className="font-mono text-[10px] uppercase text-cloud/55">
              Spoken Output
            </p>
            <p className="mt-1 text-sm font-semibold text-cloud">
              {lastSpoken ?? "Press Start or Step to run binocular gaze-to-blink."}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* Simulation 2: Single-Eye Squint (Openness Comparison + Dominant Eye Lock)  */
/* -------------------------------------------------------------------------- */

function SingleEyeSquintSimulation({
  onSpeak,
}: {
  onSpeak: (text: string, onEnd?: () => void) => void;
}) {
  const [running, setRunning] = useState(false);
  const [leftOpen, setLeftOpen] = useState(0.92);
  const [rightOpen, setRightOpen] = useState(0.89);
  const [dominantEye, setDominantEye] = useState<"left" | "right" | "none">("none");
  const [statusMsg, setStatusMsg] = useState(
    "Comparing left and right eye openness baselines."
  );
  const stepRef = useRef(0);

  const evaluateDominant = useCallback((l: number, r: number) => {
    const diff = Math.abs(l - r);
    if (diff < 0.15 && l > 0.6 && r > 0.6) {
      setDominantEye("none");
      setStatusMsg("Both eyes balanced. Waiting for squint asymmetry.");
      return "none" as const;
    }
    const dom = l >= r ? "left" : "right";
    setDominantEye(dom);
    setStatusMsg(
      dom === "left"
        ? `Right eye squint detected (${r.toFixed(2)}). Locked onto LEFT dominant eye.`
        : `Left eye squint detected (${l.toFixed(2)}). Locked onto RIGHT dominant eye.`
    );
    return dom;
  }, []);

  const performStep = useCallback(() => {
    const stage = stepRef.current % 4;
    stepRef.current += 1;

    if (stage === 0) {
      setLeftOpen(0.91);
      setRightOpen(0.24);
      setDominantEye("left");
      setStatusMsg("Asymmetry detected: Right eye squinting (0.24). Locking Left Eye.");
    } else if (stage === 1) {
      setLeftOpen(0.12);
      setRightOpen(0.22);
      setDominantEye("left");
      setStatusMsg("Dominant Left Eye blinked -> Confirmed: 'Please adjust my blanket.'");
      playAlertChime("soft");
      onSpeak("Please adjust my blanket.");
    } else if (stage === 2) {
      setLeftOpen(0.27);
      setRightOpen(0.93);
      setDominantEye("right");
      setStatusMsg("Left eye fatigued (0.27). Dominant Eye Lock switched to Right Eye.");
    } else {
      setLeftOpen(0.25);
      setRightOpen(0.11);
      setDominantEye("right");
      setStatusMsg("Dominant Right Eye blinked -> Confirmed: 'I need water.'");
      playAlertChime("soft");
      onSpeak("I need water.");
    }
  }, [onSpeak]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      performStep();
    }, 1500);
    return () => window.clearInterval(id);
  }, [running, performStep]);

  function handleReset() {
    setRunning(false);
    stepRef.current = 0;
    setLeftOpen(0.92);
    setRightOpen(0.89);
    setDominantEye("none");
    setStatusMsg("Comparing left and right eye openness baselines.");
    stopSpeaking();
    stopAlertChime();
  }

  function handleManualBlink() {
    const active = dominantEye === "none" ? (leftOpen >= rightOpen ? "left" : "right") : dominantEye;
    setDominantEye(active);
    const phrase =
      active === "left"
        ? "Left dominant eye confirmed: I need assistance."
        : "Right dominant eye confirmed: I need assistance.";
    setStatusMsg(phrase);
    playAlertChime("soft");
    onSpeak(phrase);
  }

  return (
    <section className="rounded-3xl border border-cloud-border bg-cloud-card p-6 shadow-sm sm:p-7">
      <div className="flex flex-col justify-between gap-4 border-b border-cloud-border pb-5 lg:flex-row lg:items-center">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-pine px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-mint">
              <Activity className="h-3 w-3" />
              Simulation 02
            </span>
            <span className="rounded-full bg-mint-soft px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-pine">
              Dominant Eye Lock
            </span>
          </div>
          <h2 className="font-display text-xl font-extrabold text-pine sm:text-2xl">
            Single-Eye Squint (Openness Comparison + Dominant Eye Lock)
          </h2>
          <p className="text-sm text-pine/72">
            Compares left vs. right eyelid openness in real time, locks onto the clearer
            dominant eye, and ignores involuntary squints on the weaker eye.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setRunning((r) => !r)}
            className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl bg-pine px-4 text-xs font-extrabold text-mint transition hover:bg-pine-1"
          >
            <Play className="h-3.5 w-3.5" />
            <span>{running ? "Pause" : "Start"}</span>
          </button>
          <button
            type="button"
            onClick={performStep}
            className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-cloud-border bg-cloud px-4 text-xs font-bold text-pine transition hover:border-mint"
          >
            <SkipForward className="h-3.5 w-3.5" />
            <span>Step</span>
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-cloud-border bg-cloud px-3.5 text-xs font-bold text-pine/80 transition hover:text-pine"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-12">
        <div className="space-y-4 rounded-2xl border border-cloud-border bg-cloud p-5 lg:col-span-7">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-pine">
              <span>Left Eye Openness</span>
              <span className="font-mono text-pine/80">{Math.round(leftOpen * 100)}%</span>
            </div>
            <input
              type="range"
              min={0.05}
              max={1}
              step={0.01}
              value={leftOpen}
              onChange={(e) => {
                const next = Number(e.target.value);
                setLeftOpen(next);
                evaluateDominant(next, rightOpen);
              }}
              aria-label="Left Eye Openness"
              className="w-full accent-[#061814]"
            />
            <div className="h-2.5 overflow-hidden rounded-full bg-cloud-border">
              <div
                className={cn(
                  "h-full transition-all duration-300",
                  dominantEye === "left" ? "bg-mint" : "bg-pine"
                )}
                style={{ width: `${Math.round(leftOpen * 100)}%` }}
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-pine">
              <span>Right Eye Openness</span>
              <span className="font-mono text-pine/80">{Math.round(rightOpen * 100)}%</span>
            </div>
            <input
              type="range"
              min={0.05}
              max={1}
              step={0.01}
              value={rightOpen}
              onChange={(e) => {
                const next = Number(e.target.value);
                setRightOpen(next);
                evaluateDominant(leftOpen, next);
              }}
              aria-label="Right Eye Openness"
              className="w-full accent-[#061814]"
            />
            <div className="h-2.5 overflow-hidden rounded-full bg-cloud-border">
              <div
                className={cn(
                  "h-full transition-all duration-300",
                  dominantEye === "right" ? "bg-mint" : "bg-pine"
                )}
                style={{ width: `${Math.round(rightOpen * 100)}%` }}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={handleManualBlink}
            className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl bg-mint px-4 text-xs font-extrabold text-pine transition hover:brightness-105"
          >
            <Volume2 className="h-4 w-4" />
            <span>Trigger Dominant-Eye Blink</span>
          </button>
        </div>

        <div className="flex flex-col justify-between rounded-2xl bg-pine p-5 text-cloud lg:col-span-5">
          <div>
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-mint">
              Lock State
            </span>
            <p className="mt-2 font-display text-2xl font-extrabold">
              {dominantEye === "left"
                ? "LEFT EYE LOCKED"
                : dominantEye === "right"
                  ? "RIGHT EYE LOCKED"
                  : "BALANCED (BOTH)"}
            </p>
            <p className="mt-2 text-xs leading-relaxed text-cloud/75">{statusMsg}</p>
          </div>
          <div className="mt-4 rounded-xl bg-pine-1 p-3 font-mono text-[11px] text-mint">
            Delta: {Math.abs(leftOpen - rightOpen).toFixed(2)} | Threshold: 0.15
          </div>
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* Simulation 3: Dual-Eye Squint / Paralysis (Nose-Tip Head-Pose Steering)    */
/* -------------------------------------------------------------------------- */

function DualEyeHeadPoseSimulation({
  onSpeak,
  language,
}: {
  onSpeak: (text: string, onEnd?: () => void) => void;
  language: LanguageCode;
}) {
  const [running, setRunning] = useState(false);
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  const [yaw, setYaw] = useState(0);
  const [pitch, setPitch] = useState(0);
  const [lastSpoken, setLastSpoken] = useState<string | null>(null);
  const idxRef = useRef(0);

  const steerToQuadrant = useCallback(
    (idx: number) => {
      const q = HEAD_POSE_QUADRANTS[idx];
      const spoken = getLocalizedText(q.phrase, language);
      setActiveIdx(idx);
      setYaw(q.yaw);
      setPitch(q.pitch);
      setLastSpoken(spoken);
      playAlertChime("soft");
      onSpeak(spoken);
    },
    [language, onSpeak]
  );

  const performStep = useCallback(() => {
    const nextIdx = idxRef.current % HEAD_POSE_QUADRANTS.length;
    idxRef.current += 1;
    steerToQuadrant(nextIdx);
  }, [steerToQuadrant]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      performStep();
    }, 1700);
    return () => window.clearInterval(id);
  }, [running, performStep]);

  function handleReset() {
    setRunning(false);
    idxRef.current = 0;
    setActiveIdx(null);
    setYaw(0);
    setPitch(0);
    setLastSpoken(null);
    stopSpeaking();
    stopAlertChime();
  }

  return (
    <section className="rounded-3xl border border-cloud-border bg-cloud-card p-6 shadow-sm sm:p-7">
      <div className="flex flex-col justify-between gap-4 border-b border-cloud-border pb-5 lg:flex-row lg:items-center">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-pine px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-mint">
              <Compass className="h-3 w-3" />
              Simulation 03
            </span>
            <span className="rounded-full bg-mint-soft px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-pine">
              Head-Pose Fallback
            </span>
          </div>
          <h2 className="font-display text-xl font-extrabold text-pine sm:text-2xl">
            Dual-Eye Squint / Paralysis (Nose-Tip Head-Pose Steering)
          </h2>
          <p className="text-sm text-pine/72">
            When both eyes remain below 0.25 openness, BLINK switches to nose-tip yaw &amp;
            pitch tracking to steer across directional need quadrants.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setRunning((r) => !r)}
            className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl bg-pine px-4 text-xs font-extrabold text-mint transition hover:bg-pine-1"
          >
            <Play className="h-3.5 w-3.5" />
            <span>{running ? "Pause" : "Start"}</span>
          </button>
          <button
            type="button"
            onClick={performStep}
            className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-cloud-border bg-cloud px-4 text-xs font-bold text-pine transition hover:border-mint"
          >
            <SkipForward className="h-3.5 w-3.5" />
            <span>Step</span>
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-cloud-border bg-cloud px-3.5 text-xs font-bold text-pine/80 transition hover:text-pine"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-12">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:col-span-7">
          {HEAD_POSE_QUADRANTS.map((q, idx) => {
            const selected = activeIdx === idx;
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => steerToQuadrant(idx)}
                className={cn(
                  "flex flex-col items-start justify-between rounded-2xl border-2 p-4 text-left transition",
                  selected
                    ? "border-mint bg-pine text-cloud shadow-lg"
                    : "border-cloud-border bg-cloud text-pine hover:border-mint"
                )}
              >
                <span
                  className={cn(
                    "font-mono text-[10px] font-bold uppercase",
                    selected ? "text-mint" : "text-pine/55"
                  )}
                >
                  Tilt {q.direction}
                </span>
                <p className="mt-3 font-display text-lg font-extrabold">
                  {getLocalizedText(q.label, language)}
                </p>
                <span
                  className={cn(
                    "mt-2 font-mono text-[10px]",
                    selected ? "text-cloud/75" : "text-pine/60"
                  )}
                >
                  Yaw {q.yaw}° / Pitch {q.pitch}°
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col justify-between rounded-2xl bg-pine p-5 text-cloud lg:col-span-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-mint">
                Nose-Tip Vector
              </span>
              <p className="mt-1 font-mono text-sm text-cloud/85">
                L: 0.18 | R: 0.20 (Dual Squint)
              </p>
              <p className="mt-1 font-mono text-xs text-mint">
                Yaw: {yaw}° · Pitch: {pitch}°
              </p>
            </div>

            <div className="relative h-20 w-20 shrink-0 rounded-full border border-mint/40 bg-pine-1">
              <div className="absolute inset-x-0 top-1/2 h-px bg-cloud/15" />
              <div className="absolute inset-y-0 left-1/2 w-px bg-cloud/15" />
              <div
                className="absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-mint shadow-[0_0_12px_#34d399] transition-all duration-300"
                style={{
                  left: `${50 + yaw * 1.6}%`,
                  top: `${50 + pitch * 1.8}%`,
                }}
              />
            </div>
          </div>

          <div className="mt-4 rounded-xl border border-cloud/10 bg-pine-1 p-3.5">
            <p className="font-mono text-[10px] uppercase text-cloud/55">
              Head-Pose Spoken Output
            </p>
            <p className="mt-1 text-sm font-semibold text-cloud">
              {lastSpoken ?? "Click a quadrant or press Start/Step to steer with nose-tip."}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* Simulation 4: Blind + Non-Verbal Time-to-Speech & Speech-to-Speech         */
/* -------------------------------------------------------------------------- */

function BlindTimeToSpeechSimulation({
  onSpeak,
  language,
}: {
  onSpeak: (text: string, onEnd?: () => void) => void;
  language: LanguageCode;
}) {
  const [running, setRunning] = useState(false);
  const [optionIdx, setOptionIdx] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(BLIND_COUNTDOWN_SECONDS);
  const [confirmedOption, setConfirmedOption] = useState<string | null>(null);
  const [caregiverReply, setCaregiverReply] = useState<string | null>(null);
  const replyTimeoutRef = useRef<number | null>(null);
  const optionIdxRef = useRef(0);
  const secondsLeftRef = useRef(BLIND_COUNTDOWN_SECONDS);

  const clearReplyTimeout = useCallback(() => {
    if (replyTimeoutRef.current !== null) {
      window.clearTimeout(replyTimeoutRef.current);
      replyTimeoutRef.current = null;
    }
  }, []);

  const announceOption = useCallback(
    (idx: number) => {
      const opt = BLIND_OPTIONS[idx];
      const optLabel = getLocalizedText(opt.label, language);
      onSpeak(
        `Option ${opt.number}: ${optLabel}. Tap, blink, or press Space within 4 seconds to select`
      );
    },
    [language, onSpeak]
  );

  const confirmCurrentOption = useCallback(() => {
    if (!running || confirmedOption) return;
    const opt = BLIND_OPTIONS[optionIdx];
    const optLabel = getLocalizedText(opt.label, language);
    setRunning(false);
    setConfirmedOption(optLabel);
    setCaregiverReply(null);

    const requestMsg = `${optLabel} requested. Notifying caregivers`;
    const replyMsg = `Caregiver Maya is coming with ${optLabel}`;

    let replied = false;
    const deliverReply = () => {
      if (replied) return;
      replied = true;
      clearReplyTimeout();
      playAlertChime("taptalk-signature");
      setCaregiverReply(replyMsg);
      window.setTimeout(() => {
        onSpeak(replyMsg);
      }, 650);
    };

    onSpeak(requestMsg, deliverReply);
    // Fallback if browser speechSynthesis is muted or unavailable
    replyTimeoutRef.current = window.setTimeout(deliverReply, 2400);
  }, [clearReplyTimeout, confirmedOption, language, onSpeak, optionIdx, running]);

  useEffect(() => {
    if (!running || confirmedOption) return;
    const id = window.setInterval(() => {
      if (secondsLeftRef.current <= 1) {
        const nextIdx = (optionIdxRef.current + 1) % BLIND_OPTIONS.length;
        optionIdxRef.current = nextIdx;
        secondsLeftRef.current = BLIND_COUNTDOWN_SECONDS;
        setOptionIdx(nextIdx);
        setSecondsLeft(BLIND_COUNTDOWN_SECONDS);
        announceOption(nextIdx);
      } else {
        const nextSec = secondsLeftRef.current - 1;
        secondsLeftRef.current = nextSec;
        setSecondsLeft(nextSec);
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [announceOption, confirmedOption, running]);

  useEffect(() => {
    if (!running || confirmedOption) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        e.preventDefault();
        confirmCurrentOption();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [confirmCurrentOption, confirmedOption, running]);

  useEffect(() => {
    return () => clearReplyTimeout();
  }, [clearReplyTimeout]);

  function handleStart() {
    clearReplyTimeout();
    if (running) {
      setRunning(false);
      stopSpeaking();
      return;
    }
    setConfirmedOption(null);
    setCaregiverReply(null);
    secondsLeftRef.current = BLIND_COUNTDOWN_SECONDS;
    setSecondsLeft(BLIND_COUNTDOWN_SECONDS);
    setRunning(true);
    announceOption(optionIdxRef.current);
  }

  function handleStep() {
    clearReplyTimeout();
    setConfirmedOption(null);
    setCaregiverReply(null);
    const nextIdx = (optionIdxRef.current + 1) % BLIND_OPTIONS.length;
    optionIdxRef.current = nextIdx;
    secondsLeftRef.current = BLIND_COUNTDOWN_SECONDS;
    setOptionIdx(nextIdx);
    setSecondsLeft(BLIND_COUNTDOWN_SECONDS);
    announceOption(nextIdx);
  }

  function handleReset() {
    clearReplyTimeout();
    setRunning(false);
    optionIdxRef.current = 0;
    secondsLeftRef.current = BLIND_COUNTDOWN_SECONDS;
    setOptionIdx(0);
    setSecondsLeft(BLIND_COUNTDOWN_SECONDS);
    setConfirmedOption(null);
    setCaregiverReply(null);
    stopSpeaking();
    stopAlertChime();
  }

  const activeOpt = BLIND_OPTIONS[optionIdx];

  return (
    <section className="rounded-3xl border border-cloud-border bg-cloud-card p-6 shadow-sm sm:p-7">
      <div className="flex flex-col justify-between gap-4 border-b border-cloud-border pb-5 lg:flex-row lg:items-center">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-pine px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-mint">
              <Headphones className="h-3 w-3" />
              Simulation 04
            </span>
            <span className="rounded-full bg-mint-soft px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-pine">
              4s Time-to-Speech + Speech-to-Speech
            </span>
          </div>
          <h2 className="font-display text-xl font-extrabold text-pine sm:text-2xl">
            Blind + Non-Verbal Time-to-Speech &amp; Speech-to-Speech
          </h2>
          <p className="text-sm text-pine/72">
            Speaks each option with a 4-second confirmation window. Confirm via tap, blink,
            or Space to notify caregivers and hear Caregiver Maya&apos;s spoken reply.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleStart}
            className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl bg-pine px-4 text-xs font-extrabold text-mint transition hover:bg-pine-1"
          >
            <Play className="h-3.5 w-3.5" />
            <span>{running ? "Pause" : "Start"}</span>
          </button>
          <button
            type="button"
            onClick={handleStep}
            className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-cloud-border bg-cloud px-4 text-xs font-bold text-pine transition hover:border-mint"
          >
            <SkipForward className="h-3.5 w-3.5" />
            <span>Step</span>
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-cloud-border bg-cloud px-3.5 text-xs font-bold text-pine/80 transition hover:text-pine"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {BLIND_OPTIONS.map((opt, idx) => {
              const optLabel = getLocalizedText(opt.label, language);
              const isActive = optionIdx === idx && !confirmedOption;
              const isConfirmed = confirmedOption === optLabel;
              return (
                <div
                  key={opt.id}
                  className={cn(
                    "rounded-2xl border-2 p-4 transition",
                    isConfirmed
                      ? "border-mint bg-pine text-cloud"
                      : isActive
                        ? "border-mint bg-mint-soft/70 text-pine"
                        : "border-cloud-border bg-cloud text-pine/65"
                  )}
                >
                  <p className="font-mono text-[10px] font-bold uppercase">
                    Option {opt.number}
                  </p>
                  <p className="mt-1 font-display text-lg font-extrabold">{optLabel}</p>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={confirmCurrentOption}
            disabled={!running || Boolean(confirmedOption)}
            className={cn(
              "flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl px-5 py-4 text-sm font-extrabold transition",
              running && !confirmedOption
                ? "bg-mint text-pine shadow-md hover:brightness-105"
                : "cursor-not-allowed bg-cloud-border/60 text-pine/45"
            )}
          >
            <EyeOff className="h-4 w-4" />
            <span>
              Tap, Blink, or Press Space to Select &ldquo;{getLocalizedText(activeOpt.label, language)}&rdquo; (
              {secondsLeft}s)
            </span>
          </button>
        </div>

        <div className="flex flex-col justify-between rounded-2xl bg-pine p-5 text-cloud lg:col-span-5">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-mint">
              Audio &amp; Reply Loop
            </span>
            <span className="font-mono text-2xl font-extrabold text-mint">
              {confirmedOption ? "LOCKED" : `${secondsLeft}s`}
            </span>
          </div>

          <div className="my-3 h-2 overflow-hidden rounded-full bg-pine-2">
            <div
              className="h-full bg-mint transition-all duration-300"
              style={{
                width: `${confirmedOption ? 100 : (secondsLeft / BLIND_COUNTDOWN_SECONDS) * 100}%`,
              }}
            />
          </div>

          <div className="space-y-2 rounded-xl bg-pine-1 p-3.5 text-xs">
            <p className="text-cloud/80">
              <strong className="text-mint">Prompt:</strong> Option {activeOpt.number}:{" "}
              {getLocalizedText(activeOpt.label, language)}. Tap, blink, or press Space within 4 seconds to select.
            </p>
            {confirmedOption && (
              <p className="flex items-center gap-1.5 text-mint">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                <span>{confirmedOption} requested. Notifying caregivers</span>
              </p>
            )}
            {caregiverReply && (
              <p className="rounded-lg bg-pine-2 p-2.5 font-semibold text-cloud">
                Speech-to-Speech Reply: &ldquo;{caregiverReply}&rdquo;
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* Simulation 5: Bedridden Night-Care Distress (5s/10s Repeat + Shake/Space)  */
/* -------------------------------------------------------------------------- */

function NightCareDistressSimulation({
  onSpeak,
}: {
  onSpeak: (text: string, onEnd?: () => void) => void;
}) {
  const [repeatSeconds, setRepeatSeconds] = useState<5 | 10>(5);
  const [ringing, setRinging] = useState(false);
  const [ringCount, setRingCount] = useState(0);
  const [countdown, setCountdown] = useState<number>(5);
  const [stoppedBy, setStoppedBy] = useState<string | null>(null);
  const countdownRef = useRef<number>(5);
  const ringCountRef = useRef<number>(0);

  const fireSirenRing = useCallback(
    (nextCount: number) => {
      ringCountRef.current = nextCount;
      setRingCount(nextCount);
      setStoppedBy(null);
      playAlertChime("emergency");
      triggerHaptic([240, 100, 240]);
      onSpeak(
        `Night care distress alert ring ${nextCount}. Shake device or press Space to stop.`
      );
    },
    [onSpeak]
  );

  const stopSiren = useCallback(
    (source: string) => {
      setRinging(false);
      stopAlertChime();
      stopSpeaking();
      setStoppedBy(source);
      onSpeak("Distress siren stopped by caregiver.");
    },
    [onSpeak]
  );

  useEffect(() => {
    if (!ringing) return;
    const unsubShake = subscribeShakeToStop(() => {
      stopSiren("Accelerometer Shake-to-Stop");
    });
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        e.preventDefault();
        stopSiren("Spacebar Acknowledge");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      unsubShake();
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [ringing, stopSiren]);

  useEffect(() => {
    if (!ringing) return;
    const id = window.setInterval(() => {
      if (countdownRef.current <= 1) {
        const nextRing = ringCountRef.current + 1;
        countdownRef.current = repeatSeconds;
        setCountdown(repeatSeconds);
        fireSirenRing(nextRing);
      } else {
        const nextSec = countdownRef.current - 1;
        countdownRef.current = nextSec;
        setCountdown(nextSec);
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [fireSirenRing, repeatSeconds, ringing]);

  function handleStart() {
    if (ringing) {
      stopSiren("Manual Pause");
      return;
    }
    setRinging(true);
    countdownRef.current = repeatSeconds;
    setCountdown(repeatSeconds);
    fireSirenRing(ringCountRef.current + 1);
  }

  function handleStep() {
    const next = ringCountRef.current + 1;
    countdownRef.current = repeatSeconds;
    setCountdown(repeatSeconds);
    fireSirenRing(next);
  }

  function handleReset() {
    setRinging(false);
    ringCountRef.current = 0;
    countdownRef.current = repeatSeconds;
    setRingCount(0);
    setCountdown(repeatSeconds);
    setStoppedBy(null);
    stopAlertChime();
    stopSpeaking();
  }

  return (
    <section className="rounded-3xl border border-cloud-border bg-cloud-card p-6 shadow-sm sm:p-7">
      <div className="flex flex-col justify-between gap-4 border-b border-cloud-border pb-5 lg:flex-row lg:items-center">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-pine px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-mint">
              <ShieldAlert className="h-3 w-3" />
              Simulation 05
            </span>
            <span className="rounded-full bg-mint-soft px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-pine">
              5s / 10s Repeat Siren + Shake-to-Stop
            </span>
          </div>
          <h2 className="font-display text-xl font-extrabold text-pine sm:text-2xl">
            Bedridden Night-Care Distress (Repeat Siren + Shake-to-Stop / Space)
          </h2>
          <p className="text-sm text-pine/72">
            Repeats the emergency TapTalk siren every 5s or 10s until silenced by phone
            shake (DeviceMotion), clicking Shake-to-Stop, or pressing Space.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleStart}
            className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl bg-pine px-4 text-xs font-extrabold text-mint transition hover:bg-pine-1"
          >
            <Play className="h-3.5 w-3.5" />
            <span>{ringing ? "Pause" : "Start"}</span>
          </button>
          <button
            type="button"
            onClick={handleStep}
            className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-cloud-border bg-cloud px-4 text-xs font-bold text-pine transition hover:border-mint"
          >
            <SkipForward className="h-3.5 w-3.5" />
            <span>Step</span>
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-cloud-border bg-cloud px-3.5 text-xs font-bold text-pine/80 transition hover:text-pine"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-12">
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-cloud-border bg-cloud p-5 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-pine/60">
                Repeat Interval
              </p>
              <p className="text-sm font-bold text-pine">
                Choose siren repeat cadence
              </p>
            </div>
            <div className="flex gap-2">
              {([5, 10] as const).map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => {
                    setRepeatSeconds(sec);
                    countdownRef.current = sec;
                    setCountdown(sec);
                  }}
                  className={cn(
                    "cursor-pointer rounded-xl px-4 py-2 font-mono text-xs font-bold transition",
                    repeatSeconds === sec
                      ? "bg-pine text-mint"
                      : "border border-cloud-border bg-cloud-card text-pine"
                  )}
                >
                  {sec}s Repeat
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => stopSiren("Shake-to-Stop Button")}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-mint px-5 py-3.5 text-sm font-extrabold text-pine transition hover:brightness-105"
          >
            <Smartphone className="h-4 w-4" />
            <span>Shake-to-Stop Siren (or Press Space)</span>
          </button>
        </div>

        <div className="flex flex-col justify-between rounded-2xl bg-pine p-5 text-cloud lg:col-span-5">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-mint">
              Night-Care Beacon
            </span>
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase",
                ringing ? "bg-mint text-pine" : "bg-pine-2 text-cloud/75"
              )}
            >
              {ringing ? (
                <>
                  <BellRing className="h-3 w-3 animate-pulse" />
                  RINGING
                </>
              ) : (
                <>
                  <VolumeX className="h-3 w-3" />
                  STANDBY
                </>
              )}
            </span>
          </div>

          <div className="my-4 grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-pine-1 p-3">
              <p className="font-mono text-[10px] uppercase text-cloud/60">Rings Sent</p>
              <p className="mt-1 font-mono text-2xl font-extrabold text-mint">
                {ringCount}
              </p>
            </div>
            <div className="rounded-xl bg-pine-1 p-3">
              <p className="font-mono text-[10px] uppercase text-cloud/60">Next Ring</p>
              <p className="mt-1 font-mono text-2xl font-extrabold text-cloud">
                {ringing ? `${countdown}s` : `${repeatSeconds}s`}
              </p>
            </div>
          </div>

          <p className="text-xs text-cloud/75">
            {stoppedBy
              ? `Silenced via ${stoppedBy}.`
              : ringing
                ? "Emergency siren active. Shake phone or press Space to silence."
                : "Press Start to begin repeat siren or Step for a single distress ring."}
          </p>
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* Page Shell                                                                 */
/* -------------------------------------------------------------------------- */

function SimulationsHubContent() {
  const speech = useTapTalkStore((s) => s.speech);
  const language = useTapTalkStore((s) => s.language);
  const setLanguage = useTapTalkStore((s) => s.setLanguage);

  const handleSpeak = useCallback(
    (text: string, onEnd?: () => void) => {
      speakText(text, speech, language, onEnd);
    },
    [language, speech]
  );

  useEffect(() => {
    return () => {
      stopSpeaking();
      stopAlertChime();
    };
  }, []);

  return (
    <div className="min-h-screen bg-cloud text-pine">
      <Navbar />

      <main className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
        <div>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 rounded-xl border border-cloud-border bg-cloud-card px-3.5 py-2 text-xs font-bold text-pine transition hover:border-mint hover:text-pine"
          >
            <span>← Back to Workspace</span>
          </Link>
        </div>

        <section className="rounded-3xl bg-pine bg-pine-grid p-6 text-cloud sm:p-9">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
            <div className="space-y-3">
              <span className="inline-flex items-center gap-2 rounded-full bg-pine-2 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-mint">
                TapTalk Interactive Lab
              </span>
              <h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
                Assistive <span className="text-mint">Simulations Hub</span>
              </h1>
              <p className="max-w-2xl text-sm leading-relaxed text-cloud/75">
                Test all five TapTalk communication and emergency-care modes with live
                browser speech synthesis and Web Audio alert chimes.
              </p>
            </div>

              <div className="flex flex-wrap items-center gap-2">
                <div
                  role="group"
                  aria-label="Simulation speech language"
                  className="inline-flex h-11 items-center gap-1 rounded-xl border border-cloud/15 bg-pine-1 p-1"
                >
                  {SIM_LANGUAGES.map((lang) => (
                    <button
                      key={lang.code}
                      type="button"
                      onClick={() => setLanguage(lang.code)}
                      title={lang.native}
                      className={cn(
                        "cursor-pointer rounded-lg px-2.5 py-1.5 font-mono text-[11px] font-extrabold transition",
                        language === lang.code
                          ? "bg-mint text-pine"
                          : "text-cloud/75 hover:text-cloud"
                      )}
                    >
                      {lang.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    stopSpeaking();
                    stopAlertChime();
                  }}
                  className="inline-flex h-11 shrink-0 cursor-pointer items-center gap-2 rounded-xl border border-cloud/15 bg-pine-1 px-4 text-xs font-bold text-cloud transition hover:border-mint hover:text-mint"
                >
                  <VolumeX className="h-4 w-4 text-mint" />
                  <span>Mute All Audio</span>
                </button>
              </div>
          </div>
        </section>

        <div className="space-y-7">
          <BinocularSimulation onSpeak={handleSpeak} language={language} />
          <SingleEyeSquintSimulation onSpeak={handleSpeak} />
          <DualEyeHeadPoseSimulation onSpeak={handleSpeak} language={language} />
          <BlindTimeToSpeechSimulation onSpeak={handleSpeak} language={language} />
          <NightCareDistressSimulation onSpeak={handleSpeak} />
        </div>
      </main>
    </div>
  );
}

export default function SimulationsPage() {
  return (
    <AuthGate toolName="Simulations Hub">
      <SimulationsHubContent />
    </AuthGate>
  );
}

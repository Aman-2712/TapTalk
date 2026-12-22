"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { RotateCcw, Volume2, VolumeX } from "lucide-react";
import { useTapTalkStore } from "@/store/useTapTalkStore";
import { speakText, stopSpeaking } from "@/lib/speech";
import { cn } from "@/lib/utils";
import type { LanguageCode } from "@/types/aac";

const LANG_OPTIONS: { code: LanguageCode; short: string; name: string }[] = [
  { code: "en", short: "EN", name: "English" },
  { code: "te", short: "తె", name: "Telugu" },
  { code: "hi", short: "हि", name: "Hindi" },
];

const QUICK_PHRASES: Record<LanguageCode, string[]> = {
  en: [
    "Hey, can you help me?",
    "I need some water please.",
    "Please wait a moment.",
    "Thank you so much.",
  ],
  te: [
    "దయచేసి నాకు సహాయం చేయండి.",
    "నాకు కొంచెం నీరు కావాలి.",
    "ఒక్క నిమిషం ఆగండి.",
    "ధన్యవాదాలు.",
  ],
  hi: [
    "कृपया मेरी मदद करें।",
    "मुझे थोड़ा पानी चाहिए।",
    "कृपया एक मिनट रुकिए।",
    "बहुत धन्यवाद।",
  ],
};

// 7 layered silver bars matching the glowing vertical equalizer geometry
const WAVE_BARS = [
  { height: 22, ghostHeight: 52, delay: 0.0, activeDelay: 0.0 },
  { height: 54, ghostHeight: 112, delay: 0.28, activeDelay: 0.1 },
  { height: 118, ghostHeight: 186, delay: 0.52, activeDelay: 0.18 },
  { height: 64, ghostHeight: 132, delay: 0.18, activeDelay: 0.06 },
  { height: 82, ghostHeight: 152, delay: 0.64, activeDelay: 0.22 },
  { height: 52, ghostHeight: 108, delay: 0.36, activeDelay: 0.14 },
  { height: 22, ghostHeight: 48, delay: 0.12, activeDelay: 0.04 },
];

export function HeroPlayground() {
  const { language, setLanguage, speech, updateSpeech } = useTapTalkStore();
  const [text, setText] = useState(QUICK_PHRASES.en[0]);
  const [speaking, setSpeaking] = useState(false);
  const [activeWordIdx, setActiveWordIdx] = useState(-1);
  const wordTimerRef = useRef<number | null>(null);

  const words = useMemo(() => {
    const cleaned = text.trim();
    return cleaned ? cleaned.split(/\s+/) : [];
  }, [text]);

  function clearWordTimer() {
    if (wordTimerRef.current) {
      window.clearInterval(wordTimerRef.current);
      wordTimerRef.current = null;
    }
  }

  useEffect(() => {
    return () => {
      clearWordTimer();
      stopSpeaking();
    };
  }, []);

  function handleLanguageChange(code: LanguageCode) {
    setLanguage(code);
    stopSpeaking();
    clearWordTimer();
    setSpeaking(false);
    setActiveWordIdx(-1);
    setText(QUICK_PHRASES[code][0]);
  }

  function handleSpeak(phraseOverride?: string) {
    const target = (phraseOverride ?? text).trim();
    if (!target) return;
    if (phraseOverride) setText(phraseOverride);

    const tokenList = target.split(/\s+/);
    clearWordTimer();
    setSpeaking(true);
    setActiveWordIdx(0);

    // Sync subtle word-by-word highlight cadence with current speech rate
    const msPerWord = Math.max(220, Math.round(420 / speech.rate));
    let current = 0;
    wordTimerRef.current = window.setInterval(() => {
      current += 1;
      if (current < tokenList.length) {
        setActiveWordIdx(current);
      } else {
        clearWordTimer();
      }
    }, msPerWord);

    speakText(target, speech, language, () => {
      clearWordTimer();
      setSpeaking(false);
      setActiveWordIdx(-1);
    });
  }

  function handleStop() {
    clearWordTimer();
    stopSpeaking();
    setSpeaking(false);
    setActiveWordIdx(-1);
  }

  return (
    <div
      id="try-live"
      className="relative flex w-full max-w-xl flex-col items-center gap-6 px-2 py-6 sm:px-4"
    >
      {/* Top compact header: status + language switcher */}
      <div className="flex w-full flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-2">
          <span
            className={cn(
              "h-2 w-2 rounded-full transition",
              speaking ? "bg-cloud animate-pulse" : "bg-cloud/60"
            )}
          />
          <span className="font-display text-[11px] font-bold uppercase tracking-[0.2em] text-cloud/80">
            {speaking ? "Speaking Live" : "Live Voice Synthesis"}
          </span>
        </div>

        <div
          className="inline-flex rounded-xl border border-cloud/20 bg-cloud/5 p-1"
          role="group"
          aria-label="Choose speech language"
        >
          {LANG_OPTIONS.map((opt) => (
            <button
              key={opt.code}
              type="button"
              onClick={() => handleLanguageChange(opt.code)}
              aria-label={`Switch to ${opt.name}`}
              className={cn(
                "min-w-[40px] rounded-lg px-2.5 py-1.5 text-xs font-extrabold transition cursor-pointer",
                language === opt.code
                  ? "bg-cloud text-pine"
                  : "text-cloud/75 hover:text-cloud"
              )}
            >
              {opt.short}
            </button>
          ))}
        </div>
      </div>

      {/* Layered Moving Silver Waveform (modeled after Image 1) */}
      <div
        className="relative flex h-[210px] w-full items-center justify-center sm:h-[230px]"
        aria-hidden="true"
      >
        {/* Subtle ambient silver radial halo */}
        <div
          className={cn(
            "pointer-events-none absolute h-44 w-72 rounded-full blur-3xl transition-opacity duration-500",
            speaking ? "opacity-45" : "opacity-25"
          )}
          style={{
            background:
              "radial-gradient(circle, rgba(226,232,240,0.65) 0%, rgba(148,163,184,0.18) 55%, transparent 100%)",
          }}
        />

        <div className="relative flex items-center justify-center gap-3.5 sm:gap-5">
          {WAVE_BARS.map((bar, idx) => (
            <div
              key={idx}
              className="relative flex h-[196px] w-5 items-center justify-center sm:w-6"
            >
              {/* Translucent outer ghost bar */}
              <span
                className={cn(
                  "silver-wave-ghost absolute w-5 rounded-full sm:w-6",
                  speaking && "is-speaking"
                )}
                style={{
                  height: `${bar.ghostHeight}px`,
                  animationDelay: `${speaking ? bar.activeDelay : bar.delay}s`,
                }}
              />
              {/* Bright silver core bar */}
              <span
                className={cn(
                  "silver-wave-bar relative w-5 rounded-full sm:w-6",
                  speaking && "is-speaking"
                )}
                style={{
                  height: `${bar.height}px`,
                  animationDelay: `${speaking ? bar.activeDelay : bar.delay}s`,
                }}
              />
            </div>
          ))}
        </div>
      </div>

      {/* Live Word-by-Word Silver Transcript (matching Image 1 caption vibe) */}
      <div
        className="min-h-[44px] w-full text-center text-2xl font-medium tracking-tight sm:text-3xl"
        aria-live="polite"
      >
        {words.length === 0 ? (
          <span className="text-cloud/40">Type a phrase to speak…</span>
        ) : (
          words.map((word, idx) => {
            const isPastOrCurrent = !speaking || idx <= activeWordIdx;
            const isNext = speaking && idx === activeWordIdx + 1;
            return (
              <span
                key={`${word}-${idx}`}
                className={cn(
                  "mr-2 inline-block transition-all duration-300",
                  isPastOrCurrent &&
                    "text-cloud drop-shadow-[0_0_12px_rgba(226,232,240,0.45)]",
                  isNext && "text-cloud/55",
                  !isPastOrCurrent && !isNext && "text-cloud/25"
                )}
              >
                {word}
              </span>
            );
          })
        )}
      </div>

      {/* Interactive Live Text-to-Speech Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (speaking) handleStop();
          else handleSpeak();
        }}
        className="flex w-full items-center gap-2 rounded-2xl border border-cloud/20 bg-cloud/5 p-1.5 backdrop-blur-sm"
      >
        <input
          type="text"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            if (speaking) handleStop();
          }}
          placeholder="Type anything to hear TapTalk speak..."
          aria-label="Live text to speech input"
          className="h-11 min-w-0 flex-1 bg-transparent px-3.5 text-sm font-medium text-cloud placeholder:text-cloud/45 focus:outline-none"
        />

        {text && (
          <button
            type="button"
            onClick={() => {
              handleStop();
              setText("");
            }}
            aria-label="Clear text"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-cloud/70 transition hover:bg-cloud/10 hover:text-cloud cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        )}

        <button
          type="submit"
          disabled={!text.trim() && !speaking}
          className="inline-flex h-11 shrink-0 items-center gap-2 rounded-xl bg-cloud px-5 text-xs font-extrabold uppercase tracking-wider text-pine transition hover:bg-mint disabled:opacity-40 cursor-pointer"
        >
          {speaking ? (
            <>
              <VolumeX className="h-4 w-4" />
              <span>Stop</span>
            </>
          ) : (
            <>
              <Volume2 className="h-4 w-4" />
              <span>Speak</span>
            </>
          )}
        </button>
      </form>

      {/* One-Tap Quick Phrases */}
      <div className="flex w-full flex-wrap justify-center gap-2">
        {QUICK_PHRASES[language].map((phrase) => (
          <button
            key={phrase}
            type="button"
            onClick={() => handleSpeak(phrase)}
            className={cn(
              "rounded-full border px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer",
              text === phrase && speaking
                ? "border-cloud bg-cloud text-pine"
                : "border-cloud/20 bg-cloud/5 text-cloud/80 hover:border-cloud/50 hover:text-cloud"
            )}
          >
            {phrase}
          </button>
        ))}
      </div>

      {/* Compact Silver Pace Slider */}
      <div className="flex w-full max-w-xs items-center gap-3 pt-1">
        <span className="font-display text-[10px] font-bold uppercase tracking-widest text-cloud/65 whitespace-nowrap">
          Pace {speech.rate.toFixed(2)}×
        </span>
        <input
          type="range"
          min={0.6}
          max={1.5}
          step={0.05}
          value={speech.rate}
          aria-label="Speech pace"
          onChange={(e) => updateSpeech({ rate: parseFloat(e.target.value) })}
          className="taptalk-slider w-full cursor-pointer"
        />
      </div>
    </div>
  );
}

"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useTapTalkStore } from "@/store/useTapTalkStore";
import { speakText, stopSpeaking } from "@/lib/speech";
import { cn } from "@/lib/utils";

const AMBIENT_PHRASES = [
  "Hey, can you help me?",
  "I need some water please.",
  "Please wait a moment.",
  "Thank you so much.",
];

// 7 tall, spacious layered silver bars filling the hero canvas
const WAVE_BARS = [
  { height: 28, ghostHeight: 68, delay: 0.0, activeDelay: 0.0 },
  { height: 76, ghostHeight: 152, delay: 0.28, activeDelay: 0.08 },
  { height: 158, ghostHeight: 248, delay: 0.52, activeDelay: 0.16 },
  { height: 92, ghostHeight: 184, delay: 0.18, activeDelay: 0.05 },
  { height: 118, ghostHeight: 212, delay: 0.64, activeDelay: 0.2 },
  { height: 72, ghostHeight: 148, delay: 0.36, activeDelay: 0.12 },
  { height: 28, ghostHeight: 64, delay: 0.12, activeDelay: 0.04 },
];

export function HeroPlayground() {
  const { language, speech } = useTapTalkStore();
  const [phraseIdx, setPhraseIdx] = useState(0);
  const [speaking, setSpeaking] = useState(false);
  const [revealedCount, setRevealedCount] = useState(3);
  const wordTimerRef = useRef<number | null>(null);

  const currentPhrase = AMBIENT_PHRASES[phraseIdx];
  const words = useMemo(() => currentPhrase.split(/\s+/), [currentPhrase]);

  function clearWordTimer() {
    if (wordTimerRef.current) {
      window.clearInterval(wordTimerRef.current);
      wordTimerRef.current = null;
    }
  }

  // Gentle ambient word-by-word reveal loop matching the reference visual
  useEffect(() => {
    if (speaking) return;
    setRevealedCount(1);
    const total = words.length;
    let step = 1;
    const timer = window.setInterval(() => {
      step += 1;
      if (step <= total + 2) {
        setRevealedCount(Math.min(step, total));
      } else {
        setPhraseIdx((prev) => (prev + 1) % AMBIENT_PHRASES.length);
      }
    }, 820);
    return () => window.clearInterval(timer);
  }, [phraseIdx, speaking, words.length]);

  useEffect(() => {
    return () => {
      clearWordTimer();
      stopSpeaking();
    };
  }, []);

  function handleToggleSpeak() {
    if (speaking) {
      clearWordTimer();
      stopSpeaking();
      setSpeaking(false);
      return;
    }

    clearWordTimer();
    setSpeaking(true);
    setRevealedCount(1);

    const msPerWord = Math.max(220, Math.round(420 / speech.rate));
    let step = 1;
    wordTimerRef.current = window.setInterval(() => {
      step += 1;
      if (step <= words.length) {
        setRevealedCount(step);
      } else {
        clearWordTimer();
      }
    }, msPerWord);

    speakText(currentPhrase, speech, language, () => {
      clearWordTimer();
      setSpeaking(false);
    });
  }

  return (
    <button
      id="try-live"
      type="button"
      onClick={handleToggleSpeak}
      aria-label={
        speaking
          ? `Stop speaking: ${currentPhrase}`
          : `Tap to hear TapTalk speak: ${currentPhrase}`
      }
      className="group relative flex min-h-[360px] w-full flex-col items-center justify-center gap-10 bg-transparent px-4 py-10 text-center focus-visible:outline-mint cursor-pointer sm:min-h-[430px]"
    >
      {/* Layered Moving Silver Waveform spanning full open space */}
      <div
        className="relative flex h-[240px] w-full items-center justify-center sm:h-[280px]"
        aria-hidden="true"
      >
        <div
          className={cn(
            "pointer-events-none absolute h-64 w-96 max-w-full rounded-full blur-3xl transition-opacity duration-500",
            speaking
              ? "opacity-50"
              : "opacity-28 group-hover:opacity-40"
          )}
          style={{
            background:
              "radial-gradient(circle, rgba(226,232,240,0.65) 0%, rgba(148,163,184,0.16) 55%, transparent 100%)",
          }}
        />

        <div className="relative flex items-center justify-center gap-4 sm:gap-7">
          {WAVE_BARS.map((bar, idx) => (
            <div
              key={idx}
              className="relative flex h-[256px] w-6 items-center justify-center sm:w-8"
            >
              <span
                className={cn(
                  "silver-wave-ghost absolute w-6 rounded-full sm:w-8",
                  speaking && "is-speaking"
                )}
                style={{
                  height: `${bar.ghostHeight}px`,
                  animationDelay: `${speaking ? bar.activeDelay : bar.delay}s`,
                }}
              />
              <span
                className={cn(
                  "silver-wave-bar relative w-6 rounded-full sm:w-8",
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

      {/* Pure word-by-word silver caption (zero extra controls) */}
      <p
        className="min-h-[48px] max-w-xl text-2xl font-medium tracking-tight sm:text-4xl"
        aria-live="polite"
      >
        {words.map((word, idx) => {
          const isLit = idx < revealedCount;
          const isNext = idx === revealedCount;
          return (
            <span
              key={`${phraseIdx}-${word}-${idx}`}
              className={cn(
                "mr-2.5 inline-block transition-all duration-500 last:mr-0",
                isLit &&
                  "text-cloud drop-shadow-[0_0_16px_rgba(226,232,240,0.5)]",
                isNext && "text-cloud/45",
                !isLit && !isNext && "text-cloud/15"
              )}
            >
              {word}
            </span>
          );
        })}
      </p>
    </button>
  );
}

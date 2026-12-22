"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { TapTalkLogo } from "@/components/TapTalkLogo";
import { db, ensureDatabaseSeeded } from "@/lib/db";
import { useTapTalkStore } from "@/store/useTapTalkStore";
import { getLocalizedText } from "@/lib/utils";
import type { AACCard, GridSize, LanguageCode } from "@/types/aac";

const GRID_SIZES: GridSize[] = [2, 3, 4, 5, 6];
const LANGUAGES: LanguageCode[] = ["en", "te", "hi"];

export function EyeGazeIntro() {
  const router = useRouter();
  const language = useTapTalkStore((state) => state.language);
  const setLanguage = useTapTalkStore((state) => state.setLanguage);
  const accessibility = useTapTalkStore((state) => state.accessibility);
  const updateAccessibility = useTapTalkStore((state) => state.updateAccessibility);
  const [cards, setCards] = useState<AACCard[]>([]);
  const [vocabularyError, setVocabularyError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    ensureDatabaseSeeded()
      .then(async () => {
        const savedCards = await db.cards.orderBy("order").toArray();
        if (active) setCards(savedCards);
      })
      .catch((error: unknown) => {
        if (active) {
          setVocabularyError(
            error instanceof Error ? error.message : "The offline vocabulary could not be loaded."
          );
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const previewCards = useMemo(
    () => cards.slice(0, accessibility.gridSize ** 2),
    [cards, accessibility.gridSize]
  );

  function startCalibration() {
    sessionStorage.setItem("taptalk_eye_gaze_setup_started", "true");
    sessionStorage.setItem("taptalk_eye_gaze_return_path", "/eye-gaze");
    router.push("/eye-gaze/calibrate");
  }

  return (
    <main
      data-contrast={accessibility.contrast === "high" ? "high" : "standard"}
      className="min-h-screen bg-cloud text-pine"
    >
      <header className="border-b border-cloud-border bg-pine px-5 py-5 text-cloud sm:px-8">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
          <Link href="/" aria-label="TapTalk home" className="rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-mint">
            <TapTalkLogo inverted />
          </Link>
          <span className="rounded-full border border-mint/50 px-3 py-1.5 text-xs font-extrabold uppercase tracking-wider text-mint">
            NOT CALIBRATED
          </span>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-8 px-5 py-8 sm:px-8 lg:grid-cols-[minmax(0,1fr)_320px] lg:py-12">
        <section>
          <p className="text-sm font-extrabold uppercase tracking-[0.18em] text-pine-3">Eye-gaze communication</p>
          <h1 className="mt-2 max-w-3xl font-display text-3xl font-extrabold leading-tight sm:text-4xl">
            Explore your communication board
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-pine/75 sm:text-base">
            Choose a card to build a message. This preview works with touch, mouse, keyboard, and scanning; the webcam is not accessed on this page. Start webcam-based gaze calibration only when you are ready.
          </p>

          <div
            className="mt-7 grid gap-3 rounded-2xl border-2 border-pine/30 bg-cloud-card p-4 sm:gap-4 sm:p-6"
            style={{ gridTemplateColumns: `repeat(${accessibility.gridSize}, minmax(0, 1fr))` }}
            role="group"
            aria-label="Communication grid preview"
          >
            {previewCards.map((card) => (
              <button
                type="button"
                key={card.id}
                onClick={() => useTapTalkStore.getState().addToSentence(card)}
                className="aac-tile flex min-h-20 flex-col items-center justify-center gap-2 rounded-xl border-2 border-pine/25 bg-white px-2 py-3 text-center transition hover:border-pine-3 focus-visible:outline focus-visible:outline-4 focus-visible:outline-mint sm:min-h-24"
                aria-label={getLocalizedText(card.label, language)}
              >
                <span aria-hidden="true" className="text-2xl">{card.emoji ?? "💬"}</span>
                <span className="text-xs font-extrabold sm:text-sm">{getLocalizedText(card.label, language)}</span>
              </button>
            ))}
            {previewCards.length === 0 && (
              <p className="col-span-full rounded-lg border border-dashed border-pine/30 p-6 text-center text-sm">
                Loading your offline vocabulary…
              </p>
            )}
          </div>
          {vocabularyError && <p className="mt-3 rounded-lg border border-red-300 bg-red-50 p-3 text-sm font-semibold text-red-900" role="alert">{vocabularyError}</p>}
          <p className="mt-3 text-xs font-semibold text-pine/65">
            Grid preview · {accessibility.gridSize} × {accessibility.gridSize} · {language.toUpperCase()}
          </p>
        </section>

        <aside className="space-y-4">
          <section className="rounded-2xl border border-cloud-border bg-white p-5 shadow-sm">
            <h2 className="text-lg font-extrabold">Eye-gaze setup</h2>
            <p className="mt-2 text-sm leading-5 text-pine/70">
              Camera permission is not requested on this page. You choose when to begin calibration.
            </p>
            <button
              type="button"
              onClick={startCalibration}
              className="mt-5 min-h-14 w-full rounded-xl bg-pine px-4 py-3 text-sm font-extrabold text-cloud transition hover:bg-pine-2 focus-visible:outline focus-visible:outline-4 focus-visible:outline-mint"
            >
              Calibrate Eye Tracking
            </button>
          </section>

          <section className="rounded-2xl border border-cloud-border bg-white p-5">
            <h2 className="font-extrabold">Accessibility controls</h2>
            <label className="mt-4 block text-sm font-bold">
              Grid size
              <select
                className="mt-2 min-h-11 w-full rounded-lg border-2 border-cloud-border bg-white px-3"
                value={accessibility.gridSize}
                onChange={(event) => updateAccessibility({ gridSize: Number(event.target.value) as GridSize })}
              >
                {GRID_SIZES.map((size) => <option key={size} value={size}>{size} × {size}</option>)}
              </select>
            </label>
            <label className="mt-4 block text-sm font-bold">
              Language
              <select
                className="mt-2 min-h-11 w-full rounded-lg border-2 border-cloud-border bg-white px-3"
                value={language}
                onChange={(event) => setLanguage(event.target.value as LanguageCode)}
              >
                {LANGUAGES.map((code) => <option key={code} value={code}>{code.toUpperCase()}</option>)}
              </select>
            </label>
            <label className="mt-4 flex min-h-11 items-center justify-between gap-4 text-sm font-bold">
              High contrast
              <input
                type="checkbox"
                checked={accessibility.contrast === "high"}
                onChange={(event) => updateAccessibility({ contrast: event.target.checked ? "high" : "standard" })}
                className="h-5 w-5 accent-pine"
              />
            </label>
            <label className="mt-4 block text-sm font-bold">
              Dwell time: {accessibility.dwellTimeMs} ms
              <input
                className="mt-2 block w-full accent-pine"
                type="range"
                min={400}
                max={2000}
                step={100}
                value={accessibility.dwellTimeMs}
                onChange={(event) => updateAccessibility({ dwellTimeMs: Number(event.target.value) })}
              />
            </label>
          </section>

          <nav className="grid gap-2 rounded-2xl border border-cloud-border bg-white p-5" aria-label="Alternative communication methods">
            <h2 className="font-extrabold">Prefer another input method?</h2>
            <Link className="rounded-lg border border-pine/20 px-4 py-3 text-sm font-bold hover:bg-mint-soft" href="/board">
              Use the Board with touch or scanning
            </Link>
            <Link className="rounded-lg border border-pine/20 px-4 py-3 text-sm font-bold hover:bg-mint-soft" href="/accessibility">
              Change accessibility settings
            </Link>
          </nav>
        </aside>
      </div>
    </main>
  );
}

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  HeartHandshake,
  MessageSquare,
  Smile,
  Users,
  Utensils,
  Zap,
} from "lucide-react";
import { mapGazeToScreen } from "@/lib/eye-gaze/calibration";
import { EYE_GAZE_CONFIG } from "@/lib/eye-gaze/config";
import { useEyeGazeCamera } from "@/lib/eye-gaze/useEyeGazeCamera";
import { OneEuroFilter } from "@/lib/oneEuroFilter";
import { db, ensureDatabaseSeeded, getLatestValidEyeGazeProfile } from "@/lib/db";
import { speakText } from "@/lib/speech";
import { getLocalizedText } from "@/lib/utils";
import { useTapTalkStore } from "@/store/useTapTalkStore";
import type { AACCard, AACCategory, EyeGazeProfile, LanguageCode } from "@/types/aac";

const LANGUAGES: LanguageCode[] = ["en", "te", "hi"];

const CATEGORY_ICONS = {
  HeartHandshake,
  Utensils,
  Smile,
  Users,
  Zap,
} as const;

function CategoryIcon({ name }: { name?: string }) {
  const Icon =
    name && name in CATEGORY_ICONS
      ? CATEGORY_ICONS[name as keyof typeof CATEGORY_ICONS]
      : MessageSquare;
  return <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />;
}

function sentenceText(cards: AACCard[], language: LanguageCode): string {
  return cards
    .map((card) => getLocalizedText(card.phrase ?? card.label, language))
    .filter(Boolean)
    .join(" ");
}

export function LiveRoute() {
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const camera = useEyeGazeCamera(videoRef);
  const [profile, setProfile] = useState<EyeGazeProfile | null>(null);
  const [profileChecked, setProfileChecked] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [categories, setCategories] = useState<AACCategory[]>([]);
  const [cards, setCards] = useState<AACCard[]>([]);
  const [page, setPage] = useState(0);
  const [focusedCardId, setFocusedCardId] = useState<string | null>(null);
  const [dwellProgress, setDwellProgress] = useState(0);
  const [gazePosition, setGazePosition] = useState<{ x: number; y: number } | null>(null);

  const language = useTapTalkStore((state) => state.language);
  const speech = useTapTalkStore((state) => state.speech);
  const sentenceStrip = useTapTalkStore((state) => state.sentenceStrip);
  const activeCategoryId = useTapTalkStore((state) => state.activeCategoryId);
  const accessibility = useTapTalkStore((state) => state.accessibility);
  const pageSize = accessibility.gridSize ** 2;
  const currentCategory = categories.find((category) => category.id === activeCategoryId) ?? categories[0];
  const categoryCards = useMemo(
    () => cards.filter((card) => card.categoryId === currentCategory?.id),
    [cards, currentCategory?.id]
  );
  const visibleCards = categoryCards.slice(page * pageSize, (page + 1) * pageSize);
  const sentence = sentenceText(sentenceStrip, language);
  const dwellStartRef = useRef<number | null>(null);
  const lastActivatedAtRef = useRef(Number.NEGATIVE_INFINITY);
  const activationLatchRef = useRef<string | null>(null);
  const gazeFilterXRef = useRef<OneEuroFilter | null>(null);
  const gazeFilterYRef = useRef<OneEuroFilter | null>(null);
  if (!gazeFilterXRef.current) gazeFilterXRef.current = new OneEuroFilter(0.85, 0.015, 1.0);
  if (!gazeFilterYRef.current) gazeFilterYRef.current = new OneEuroFilter(0.85, 0.015, 1.0);

  useEffect(() => {
    let active = true;
    async function loadProfileAndBoard() {
      try {
        await ensureDatabaseSeeded();
        const [latestProfile, savedCategories, savedCards] = await Promise.all([
          getLatestValidEyeGazeProfile(),
          db.categories.orderBy("order").toArray(),
          db.cards.orderBy("order").toArray(),
        ]);
        if (!active) return;
        if (!latestProfile) {
          router.replace("/eye-gaze");
          return;
        }
        setProfile(latestProfile);
        setCategories(savedCategories);
        setCards(savedCards);
        const selectedCategory = savedCategories.find(
          (category) => category.id === useTapTalkStore.getState().activeCategoryId
        );
        if (!selectedCategory && savedCategories[0]) {
          useTapTalkStore.getState().setActiveCategory(savedCategories[0].id);
        }
        setProfileChecked(true);
      } catch (error) {
        if (active) {
          setProfileError(
            error instanceof Error ? error.message : "The saved calibration could not be loaded."
          );
          setProfileChecked(true);
        }
      }
    }
    void loadProfileAndBoard();
    return () => {
      active = false;
    };
  }, [router]);

  useEffect(() => {
    if (!profile) return;
    let active = true;
    const interval = window.setInterval(() => {
      void getLatestValidEyeGazeProfile()
        .then((latest) => {
          if (!active) return;
          if (!latest || latest.id !== profile.id) {
            camera.stop();
            router.replace("/eye-gaze");
          }
        })
        .catch((error: unknown) => {
          if (!active) return;
          camera.stop();
          setProfileError(
            error instanceof Error ? error.message : "Calibration storage could not be rechecked."
          );
        });
    }, 5000);
    return () => {
        active = false;
        window.clearInterval(interval);
    };
  }, [camera.stop, profile, router]);

  useEffect(() => {
    setPage(0);
    dwellStartRef.current = null;
    activationLatchRef.current = null;
    setFocusedCardId(null);
    setDwellProgress(0);
  }, [activeCategoryId, pageSize]);

  useEffect(() => {
    dwellStartRef.current = null;
    activationLatchRef.current = null;
    setFocusedCardId(null);
    setDwellProgress(0);
  }, [page]);

  const activateCard = useCallback(
    (card: AACCard, byTouch = false) => {
      useTapTalkStore.getState().addToSentence(card);
      const current = useTapTalkStore.getState();
      const phrase = getLocalizedText(card.phrase ?? card.label, current.language);
      if (current.speech.speakOnTap) {
        speakText(phrase, current.speech, current.language);
      }
      if (byTouch) {
        activationLatchRef.current = card.id;
        lastActivatedAtRef.current = performance.now();
      }
    },
    []
  );

  useEffect(() => {
    const sample = camera.sample;
    if (
      !profile ||
      camera.status !== "ready" ||
      camera.stale ||
      !sample ||
      !sample.eyesOpen ||
      sample.headMovement ||
      sample.quality < EYE_GAZE_CONFIG.liveTrackingQuality ||
      !gridRef.current
    ) {
      dwellStartRef.current = null;
      activationLatchRef.current = null;
      gazeFilterXRef.current?.reset();
      gazeFilterYRef.current?.reset();
      setFocusedCardId(null);
      setDwellProgress(0);
      setGazePosition(null);
      return;
    }

    const mapped = mapGazeToScreen(profile.mapping, sample);
    const rawX = Math.max(0, Math.min(window.innerWidth, mapped.x * window.innerWidth));
    const rawY = Math.max(0, Math.min(window.innerHeight, mapped.y * window.innerHeight));
    const x = gazeFilterXRef.current!.filter(rawX, sample.timestamp);
    const y = gazeFilterYRef.current!.filter(rawY, sample.timestamp);
    setGazePosition({ x, y });
    const bounds = gridRef.current.getBoundingClientRect();
    if (x < bounds.left || x >= bounds.right || y < bounds.top || y >= bounds.bottom) {
      dwellStartRef.current = null;
      activationLatchRef.current = null;
      setFocusedCardId(null);
      setDwellProgress(0);
      return;
    }

    const element = document.elementFromPoint(x, y);
    const button = element?.closest<HTMLButtonElement>("[data-gaze-card-id]");
    const cardId = button?.dataset.gazeCardId;
    const card = cardId ? visibleCards.find((candidate) => candidate.id === cardId) : undefined;
    if (!card) {
      dwellStartRef.current = null;
      activationLatchRef.current = null;
      setFocusedCardId(null);
      setDwellProgress(0);
      return;
    }

    if (activationLatchRef.current === card.id) {
      setFocusedCardId(card.id);
      setDwellProgress(1);
      return;
    }
    if (activationLatchRef.current && activationLatchRef.current !== card.id) {
      activationLatchRef.current = null;
    }
    if (performance.now() - lastActivatedAtRef.current < EYE_GAZE_CONFIG.dwellCooldownMs) {
      dwellStartRef.current = null;
      setFocusedCardId(card.id);
      setDwellProgress(0);
      return;
    }
    if (focusedCardId !== card.id || dwellStartRef.current === null) {
      dwellStartRef.current = performance.now();
      setFocusedCardId(card.id);
      setDwellProgress(0);
      return;
    }

    const progress = Math.min(
      1,
      (performance.now() - dwellStartRef.current) / accessibility.dwellTimeMs
    );
    setDwellProgress(progress);
    if (progress >= 1) {
      activationLatchRef.current = card.id;
      lastActivatedAtRef.current = performance.now();
      dwellStartRef.current = null;
      setDwellProgress(1);
      activateCard(card);
    }
  }, [
    accessibility.dwellTimeMs,
    activateCard,
    camera.sample,
    camera.stale,
    camera.status,
    focusedCardId,
    profile,
    visibleCards,
  ]);

  function speakSentence() {
    const current = useTapTalkStore.getState();
    const text = sentenceText(current.sentenceStrip, current.language);
    speakText(text, current.speech, current.language);
  }

  function handleGridKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (!["ArrowRight", "ArrowLeft", "ArrowDown", "ArrowUp"].includes(event.key)) return;
    const buttons = Array.from(
      event.currentTarget.querySelectorAll<HTMLButtonElement>("[data-gaze-card-id]")
    );
    if (buttons.length === 0) return;
    event.preventDefault();
    const activeIndex = buttons.indexOf(document.activeElement as HTMLButtonElement);
    const delta = event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : -1;
    const next = (activeIndex + delta + buttons.length) % buttons.length;
    buttons[next].focus();
  }

  function chooseCategory(categoryId: string) {
    useTapTalkStore.getState().setActiveCategory(categoryId);
    setPage(0);
  }

  function beginRecalibration() {
    camera.stop();
    sessionStorage.setItem("taptalk_eye_gaze_setup_started", "true");
    sessionStorage.setItem("taptalk_eye_gaze_return_path", "/eye-gaze");
    router.push("/eye-gaze/calibrate");
  }

  if (!profileChecked) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-cloud p-6 text-pine" aria-live="polite">
        Checking saved eye-gaze calibration…
      </main>
    );
  }

  if (profileError || !profile) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-cloud p-6 text-pine">
        <div className="max-w-xl rounded-2xl border border-cloud-border bg-white p-8">
          <h1 className="font-display text-2xl font-extrabold">Eye-gaze profile unavailable</h1>
          <p className="mt-3" role="alert">{profileError ?? "No verified profile is available."}</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href="/eye-gaze" className="inline-flex min-h-12 items-center rounded-xl bg-pine px-5 font-bold text-cloud">Return to Eye-Gaze</Link>
            <Link href="/board" className="inline-flex min-h-12 items-center rounded-xl border-2 border-pine/30 px-5 font-bold">Use the Board</Link>
          </div>
        </div>
      </main>
    );
  }

  const trackingOn = camera.status === "ready";
  const gazeMapped = camera.sample ? mapGazeToScreen(profile.mapping, camera.sample) : null;
  const canShowGaze =
    trackingOn &&
    !camera.stale &&
    !!camera.sample &&
    camera.sample.eyesOpen &&
    !camera.sample.headMovement &&
    camera.sample.quality >= EYE_GAZE_CONFIG.liveTrackingQuality;

  return (
    <main
      data-contrast={accessibility.contrast}
      className={`min-h-screen bg-cloud p-4 text-pine sm:p-6 ${accessibility.contrast === "high" ? "contrast-150" : ""}`}
      style={{ fontSize: `${accessibility.fontScale}rem` }}
    >
      <div className="mx-auto max-w-7xl">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link href="/eye-gaze" className="text-sm font-bold text-pine-3 hover:underline">TapTalk / Eye-Gaze</Link>
            <h1 className="mt-1 font-display text-2xl font-extrabold sm:text-3xl">Live eye-gaze communicator</h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={beginRecalibration} className="min-h-11 rounded-lg border-2 border-pine/30 bg-white px-4 text-sm font-bold">Recalibrate</button>
            <button type="button" onClick={() => { camera.stop(); router.replace("/eye-gaze"); }} className="min-h-11 rounded-lg border-2 border-pine/30 bg-white px-4 text-sm font-bold">Return to Eye-Gaze</button>
          </div>
        </header>

        <section className="mt-5 grid gap-4 rounded-2xl border border-cloud-border bg-white p-4 sm:grid-cols-[180px_1fr] sm:p-5" aria-label="Camera and tracking status">
          <div className="relative min-h-28 overflow-hidden rounded-xl bg-pine">
            <video ref={videoRef} muted autoPlay playsInline aria-label="Live mirrored eye-tracking camera preview" className={`h-32 w-full object-cover ${trackingOn || camera.status === "paused" ? "scale-x-[-1]" : "hidden"}`} />
            {(!trackingOn && camera.status !== "paused") && <div className="flex h-32 items-center justify-center text-sm font-bold text-cloud/80">Camera is off</div>}
            {(trackingOn || camera.status === "paused") && <span className="absolute left-2 top-2 rounded-full bg-pine/90 px-2 py-1 text-[10px] font-extrabold text-mint">LOCAL</span>}
          </div>
          <div className="flex flex-col justify-center">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-widest text-pine/60">Camera status</p>
                <p className="mt-1 font-bold" role="status" aria-live="polite">{camera.status === "ready" ? camera.trackingMessage : camera.status === "paused" ? "Tracking paused" : camera.error ?? "Tracking is off"}</p>
                <p className="mt-1 text-sm text-pine/70">
                  {camera.sample && !camera.stale ? `Tracking quality ${Math.round(camera.sample.quality * 100)}%` : "No fresh gaze sample"}
                  {videoRef.current?.videoWidth ? ` · ${videoRef.current.videoWidth} × ${videoRef.current.videoHeight}` : ""}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {camera.devices.length > 1 || (camera.status === "error" && camera.devices.length > 0) ? (
                  <label className="text-sm font-bold">
                    Camera
                    <select className="ml-2 min-h-11 rounded-lg border-2 border-cloud-border bg-white px-2" value={camera.deviceId ?? ""} disabled={camera.status === "requesting" || camera.status === "initializing"} onChange={(event) => camera.selectDevice(event.target.value)}>
                      {camera.devices.map((device) => <option key={device.deviceId} value={device.deviceId}>{device.label}</option>)}
                    </select>
                  </label>
                ) : null}
                {!trackingOn && camera.status !== "paused" && (
                  <button
                    type="button"
                    onClick={() =>
                      void camera.start(
                        camera.devices.length === 0
                          ? profile.cameraDeviceId
                          : camera.devices.some((device) => device.deviceId === profile.cameraDeviceId)
                            ? profile.cameraDeviceId
                            : null
                      )
                    }
                    className="min-h-12 rounded-xl bg-pine px-5 font-extrabold text-cloud"
                  >
                    Start eye tracking
                  </button>
                )}
                {trackingOn && (
                  <button type="button" onClick={() => camera.pause()} className="min-h-12 rounded-xl border-2 border-pine/30 px-5 font-bold">Pause tracking</button>
                )}
                {camera.status === "paused" && (
                  <button type="button" onClick={() => camera.resume()} className="min-h-12 rounded-xl bg-pine px-5 font-extrabold text-cloud">Resume tracking</button>
                )}
                {camera.status !== "idle" && (
                  <button type="button" onClick={() => camera.stop()} className="min-h-12 rounded-xl border-2 border-red-400 px-4 font-bold text-red-900">Stop camera</button>
                )}
              </div>
            </div>
            {camera.error && <p className="mt-3 rounded-lg border border-red-300 bg-red-50 p-3 text-sm font-semibold text-red-900" role="alert">{camera.error}</p>}
          </div>
        </section>

        <section className="mt-5 rounded-2xl border border-cloud-border bg-white p-4 sm:p-5" aria-label="Sentence strip">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-extrabold">Your sentence</h2>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={speakSentence} disabled={!sentence} className="min-h-12 rounded-xl bg-pine px-5 font-extrabold text-cloud disabled:opacity-50">Speak</button>
              <button type="button" onClick={() => useTapTalkStore.getState().removeLastFromSentence()} disabled={sentenceStrip.length === 0} className="min-h-12 rounded-xl border-2 border-pine/30 px-4 font-bold disabled:opacity-50">Remove last card</button>
              <button type="button" onClick={() => useTapTalkStore.getState().clearSentence()} disabled={sentenceStrip.length === 0} className="min-h-12 rounded-xl border-2 border-pine/30 px-4 font-bold disabled:opacity-50">Clear sentence</button>
            </div>
          </div>
          <div className="mt-3 flex min-h-16 flex-wrap items-center gap-2 rounded-xl border-2 border-dashed border-pine/25 bg-cloud-card p-3" aria-live="polite">
            {sentenceStrip.length ? sentenceStrip.map((card, index) => (
              <span key={`${card.id}-${index}`} className="rounded-lg bg-white px-3 py-2 text-sm font-bold shadow-sm">
                {card.emoji ?? card.icon ?? "💬"} {getLocalizedText(card.label, language)}
              </span>
            )) : <span className="text-sm text-pine/60">Selected vocabulary appears here.</span>}
          </div>
        </section>

        <section className="mt-5 rounded-2xl border border-cloud-border bg-white p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-extrabold">Communication board</h2>
              <p className="mt-1 text-sm text-pine/70">
                {currentCategory ? getLocalizedText(currentCategory.label, language) : "No category selected"} · {language.toUpperCase()} · {accessibility.gridSize} × {accessibility.gridSize}
              </p>
            </div>
            <label className="text-sm font-bold">
              Language
              <select className="ml-2 min-h-11 rounded-lg border-2 border-cloud-border bg-white px-3" value={language} onChange={(event) => useTapTalkStore.getState().setLanguage(event.target.value as LanguageCode)}>
                {LANGUAGES.map((code) => <option key={code} value={code}>{code.toUpperCase()}</option>)}
              </select>
            </label>
          </div>

          <nav className="mt-4 flex gap-2 overflow-x-auto pb-2" aria-label="Vocabulary categories">
            {categories.map((category) => (
              <button
                type="button"
                key={category.id}
                onClick={() => chooseCategory(category.id)}
                aria-pressed={category.id === currentCategory?.id}
                className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl border-2 px-4 text-sm font-extrabold ${category.id === currentCategory?.id ? "border-pine bg-pine text-cloud" : "border-pine/20 bg-white hover:bg-mint-soft"}`}
              >
                <CategoryIcon name={category.icon} />
                <span>{getLocalizedText(category.label, language)}</span>
              </button>
            ))}
          </nav>

          <div
            ref={gridRef}
            role="group"
            aria-label={`${currentCategory ? getLocalizedText(currentCategory.label, language) : "Communication"} vocabulary`}
            onKeyDown={handleGridKeyDown}
            className="mt-3 grid gap-3 rounded-xl border-2 border-pine/25 bg-cloud-card p-3 sm:gap-4 sm:p-4"
            style={{ gridTemplateColumns: `repeat(${accessibility.gridSize}, minmax(0, 1fr))` }}
          >
            {visibleCards.map((card) => {
              const focused = focusedCardId === card.id;
              return (
                <button
                  type="button"
                  key={card.id}
                  data-gaze-card-id={card.id}
                  aria-label={getLocalizedText(card.label, language)}
                  onClick={() => activateCard(card, true)}
                  className={`relative flex min-h-24 flex-col items-center justify-center gap-2 overflow-hidden rounded-xl border-2 px-2 py-3 text-center font-bold transition focus-visible:outline focus-visible:outline-4 focus-visible:outline-mint sm:min-h-28 ${
                    accessibility.contrast === "high" ? "border-black bg-white text-black" : "border-pine/20 bg-white text-pine"
                  } ${focused ? `border-pine-3 ${accessibility.highVisibilityFocus ? "ring-4" : "ring-2"} ring-mint` : ""}`}
                >
                  {focused && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 h-1.5 origin-left bg-mint"
                      style={{ transform: `scaleX(${dwellProgress})` }}
                    />
                  )}
                  <span aria-hidden="true" className="text-2xl sm:text-3xl">{card.emoji ?? card.icon ?? "💬"}</span>
                  <span className="text-xs sm:text-sm">{getLocalizedText(card.label, language)}</span>
                </button>
              );
            })}
            {visibleCards.length === 0 && (
              <p className="col-span-full rounded-lg border border-dashed border-pine/30 p-6 text-center text-sm">
                No cards are saved in this category yet. Add vocabulary in Studio or choose another category.
              </p>
            )}
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-semibold" role="status" aria-live="polite">
              {camera.status === "paused" ? "Paused — gaze cannot select cards." : focusedCardId ? `Focus: ${getLocalizedText(visibleCards.find((card) => card.id === focusedCardId)?.label, language) || "vocabulary card"}` : "Focus a card with gaze, touch, mouse, or keyboard."}
            </p>
            <div className="flex min-w-48 items-center gap-2" role="progressbar" aria-label="Gaze dwell progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(dwellProgress * 100)}>
              <span className="text-xs font-bold">Dwell</span>
              <span className="h-2 flex-1 overflow-hidden rounded-full bg-pine/15">
                <span className="block h-full origin-left rounded-full bg-pine-3" style={{ transform: `scaleX(${dwellProgress})` }} />
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold">{categoryCards.length ? `${page + 1} / ${Math.max(1, Math.ceil(categoryCards.length / pageSize))}` : "0 cards"}</span>
              <button type="button" onClick={() => setPage((current) => Math.max(0, current - 1))} disabled={page === 0} className="min-h-11 min-w-11 rounded-lg border-2 border-pine/25 px-3 font-bold disabled:opacity-40" aria-label="Previous grid page">←</button>
              <button type="button" onClick={() => setPage((current) => Math.min(Math.max(0, Math.ceil(categoryCards.length / pageSize) - 1), current + 1))} disabled={page >= Math.ceil(categoryCards.length / pageSize) - 1} className="min-h-11 min-w-11 rounded-lg border-2 border-pine/25 px-3 font-bold disabled:opacity-40" aria-label="Next grid page">→</button>
            </div>
          </div>
          {gazePosition && canShowGaze && (
            <div
              aria-hidden="true"
              className="pointer-events-none fixed left-0 top-0 z-50 h-5 w-5 rounded-full border-[3px] border-white bg-mint shadow-[0_0_0_3px_#0B2821] transition-transform duration-75 ease-out will-change-transform"
              style={{
                transform: `translate3d(${gazePosition.x - 10}px, ${gazePosition.y - 10}px, 0)`,
              }}
            />
          )}
          {gazeMapped && canShowGaze && (
            <p className="mt-2 text-xs font-semibold text-pine/65" aria-live="off">
              Gaze estimate: {Math.round(gazeMapped.x * 100)}%, {Math.round(gazeMapped.y * 100)}% of screen
            </p>
          )}
        </section>

        <footer className="mt-5 flex flex-wrap items-center justify-between gap-3 text-sm">
          <p>Configured dwell: {accessibility.dwellTimeMs} ms · {speech.speakOnTap ? "Speak on selection on" : "Speak on selection off"}</p>
          <div className="flex gap-2">
            <Link href="/accessibility" className="inline-flex min-h-11 items-center rounded-lg border-2 border-pine/25 bg-white px-4 font-bold">Accessibility settings</Link>
            <Link href="/board" className="inline-flex min-h-11 items-center rounded-lg border-2 border-pine/25 bg-white px-4 font-bold">Use touch or scanning</Link>
          </div>
        </footer>
      </div>
    </main>
  );
}

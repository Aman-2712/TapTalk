"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  BellRing,
  CheckCircle2,
  Eye,
  HeartHandshake,
  LayoutGrid,
  MessageSquare,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Smile,
  Sparkles,
  Square,
  Undo2,
  Users,
  Utensils,
  Volume2,
  X,
  Zap,
  Trash2,
} from "lucide-react";
import {
  AlertDispatchOverlay,
  type ActiveAlertPayload,
} from "@/components/AlertDispatchOverlay";
import { mapGazeWithProfile } from "@/lib/eye-gaze/calibration";
import { EYE_GAZE_CONFIG } from "@/lib/eye-gaze/config";
import type { EyeGazeSample, TrackingEyeMode } from "@/lib/eye-gaze/tracker";
import { useEyeGazeCamera } from "@/lib/eye-gaze/useEyeGazeCamera";
import { DEFAULT_REPEAT_SECONDS } from "@/lib/alertEngine";
import {
  DEFAULT_EMERGENCY_CONTACTS,
  db,
  ensureDatabaseSeeded,
  getLatestValidEyeGazeProfile,
} from "@/lib/db";
import { OneEuroFilter } from "@/lib/oneEuroFilter";
import { speakText } from "@/lib/speech";
import { getLocalizedText } from "@/lib/utils";
import { useTapTalkStore } from "@/store/useTapTalkStore";
import type {
  AACCard,
  AACCategory,
  EmergencyContact,
  EyeGazeProfile,
  LanguageCode,
} from "@/types/aac";

const LANGUAGES: LanguageCode[] = ["en", "te", "hi"];
const REPEAT_STORAGE_KEY = "taptalk-alert-repeat";
const DEADZONE_PX = 24;
const MEDIAN_WINDOW = 5;
const BLINK_SCORE_THRESHOLD = 0.48;
const INTENTIONAL_BLINK_MIN_MS = 220;
const INTENTIONAL_BLINK_MAX_MS = 1600;
const POINTER_FRAME_INTERVAL_MS = 50; // Calm ~20 FPS visual pointer update
const LOCK_GRACE_MS = 750;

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
  return <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
}

const EYE_MODES: {
  id: TrackingEyeMode;
  label: string;
  shortDesc: string;
}[] = [
  {
    id: "left",
    label: "Left Eye",
    shortDesc: "Tracks left eye only + left blink confirms",
  },
  {
    id: "right",
    label: "Right Eye",
    shortDesc: "Tracks right eye only + right blink confirms",
  },
  {
    id: "squint-single",
    label: "Single Squint",
    shortDesc: "Auto-uses the clearer open eye",
  },
  {
    id: "head-pose",
    label: "Head Pose",
    shortDesc: "Dual-squint safe nose-tip steering",
  },
];

function sentenceText(cards: AACCard[], language: LanguageCode): string {
  return cards
    .map((card) => getLocalizedText(card.phrase ?? card.label, language))
    .filter(Boolean)
    .join(" ");
}

function getActiveGazeInput(
  sample: EyeGazeSample,
  mode: TrackingEyeMode
): { x: number; y: number } | null {
  if (mode === "head-pose") {
    return null; // Handled directly via screen-relative head yaw/pitch
  }
  if (mode === "binocular") {
    // 1:1 match with calibration's binocular (left + right)/2 iris average
    return { x: sample.x, y: sample.y };
  }
  if (mode === "left") {
    if (sample.leftX === null || sample.leftY === null) return null;
    return { x: sample.leftX, y: sample.leftY };
  }
  if (mode === "right") {
    if (sample.rightX === null || sample.rightY === null) return null;
    return { x: sample.rightX, y: sample.rightY };
  }
  // single-squint: auto-pick whichever eye is more clearly open
  if (sample.leftX !== null && sample.leftY !== null && sample.leftOpenRatio >= sample.rightOpenRatio) {
    return { x: sample.leftX, y: sample.leftY };
  }
  if (sample.rightX !== null && sample.rightY !== null) {
    return { x: sample.rightX, y: sample.rightY };
  }
  return { x: sample.x, y: sample.y };
}

function isSelectedEyeBlinking(
  sample: EyeGazeSample,
  mode: TrackingEyeMode,
  baselineOpenRatio: number
): boolean {
  const adaptiveRatioCut = Math.max(0.035, baselineOpenRatio * 0.42);
  const leftBlink =
    sample.leftBlinkScore > BLINK_SCORE_THRESHOLD ||
    (sample.leftX !== null && sample.leftOpenRatio < adaptiveRatioCut);
  const rightBlink =
    sample.rightBlinkScore > BLINK_SCORE_THRESHOLD ||
    (sample.rightX !== null && sample.rightOpenRatio < adaptiveRatioCut);

  if (mode === "binocular") {
    const avgScore = (sample.leftBlinkScore + sample.rightBlinkScore) / 2;
    return avgScore >= BLINK_SCORE_THRESHOLD || (leftBlink && rightBlink);
  }
  if (mode === "left") return leftBlink;
  if (mode === "right") return rightBlink;
  if (mode === "squint-single") {
    return sample.leftOpenRatio >= sample.rightOpenRatio ? leftBlink : rightBlink;
  }
  return leftBlink && rightBlink;
}

function getModeLabel(mode: TrackingEyeMode): string {
  switch (mode) {
    case "binocular":
      return "Binocular Both-Eyes + Blink";
    case "left":
      return "Left-Eye Precision + Blink";
    case "right":
      return "Right-Eye Precision + Blink";
    case "squint-single":
      return "Squint-Safe Dominant Eye";
    case "head-pose":
      return "Dual-Squint Head-Pose Steering";
  }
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
  const [contacts, setContacts] = useState<EmergencyContact[]>([]);
  const [repeatSeconds, setRepeatSeconds] = useState<5 | 10>(
    DEFAULT_REPEAT_SECONDS
  );
  const [alertTrigger, setAlertTrigger] = useState<ActiveAlertPayload | null>(
    null
  );

  const [selectedCategoryId, setSelectedCategoryId] = useState<string>("__all__");
  const [driftOffset, setDriftOffset] = useState<{ dx: number; dy: number }>({
    dx: 0,
    dy: 0,
  });
  const [eyeMode, setEyeMode] = useState<TrackingEyeMode>("binocular");
  const [confirmMode, setConfirmMode] = useState<"blink" | "dwell">("blink");
  const [focusedCardId, setFocusedCardId] = useState<string | null>(null);
  const [dwellProgress, setDwellProgress] = useState(0);
  const [blinkDetected, setBlinkDetected] = useState(false);
  const [lastConfirmed, setLastConfirmed] = useState<string | null>(null);
  const [gazePosition, setGazePosition] = useState<{ x: number; y: number } | null>(
    null
  );
  const cursorTargetRef = useRef<{ x: number; y: number } | null>(null);
  const cursorDomRef = useRef<HTMLDivElement | null>(null);
  const [showAddNeed, setShowAddNeed] = useState(false);
  const [newNeedLabel, setNewNeedLabel] = useState("");
  const [newNeedEmoji, setNewNeedEmoji] = useState("🫶");
  const [newNeedPhrase, setNewNeedPhrase] = useState("");
  const [newNeedIsAlert, setNewNeedIsAlert] = useState(true);

  const language = useTapTalkStore((state) => state.language);
  const speech = useTapTalkStore((state) => state.speech);
  const sentenceStrip = useTapTalkStore((state) => state.sentenceStrip);
  const accessibility = useTapTalkStore((state) => state.accessibility);

  const filteredCards = useMemo(() => {
    if (selectedCategoryId === "__all__") return cards;
    return cards.filter((card) => card.categoryId === selectedCategoryId);
  }, [cards, selectedCategoryId]);

  const coreCards = useMemo(
    () => filteredCards.filter((c) => !c.id.startsWith("custom-")),
    [filteredCards]
  );
  const customSubGridCards = useMemo(
    () => filteredCards.filter((c) => c.id.startsWith("custom-")),
    [filteredCards]
  );
  const visibleCards = filteredCards;

  const sentence = sentenceText(sentenceStrip, language);

  const dwellStartRef = useRef<number | null>(null);
  const blinkStartedAtRef = useRef<number | null>(null);
  const blinkTargetCardIdRef = useRef<string | null>(null);
  const blinkFiredForClosureRef = useRef<boolean>(false);
  const lastActivatedAtRef = useRef(Number.NEGATIVE_INFINITY);
  const activationLatchRef = useRef<string | null>(null);
  const lastLockedCardRef = useRef<string | null>(null);
  const lastLockedAtRef = useRef<number>(0);
  const baselineOpenRef = useRef<number>(0.12);
  const medianWindowRef = useRef<{ x: number; y: number }[]>([]);
  const smoothedPosRef = useRef<{ x: number; y: number } | null>(null);
  const headOriginRef = useRef<{ yaw: number; pitch: number } | null>(null);
  const gazeFilterXRef = useRef<OneEuroFilter | null>(null);
  const gazeFilterYRef = useRef<OneEuroFilter | null>(null);
  if (!gazeFilterXRef.current)
    gazeFilterXRef.current = new OneEuroFilter(0.3, 0.003, 1.0);
  if (!gazeFilterYRef.current)
    gazeFilterYRef.current = new OneEuroFilter(0.3, 0.003, 1.0);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(REPEAT_STORAGE_KEY);
      if (saved === "10") setRepeatSeconds(10);
    } catch {
      // Ignore storage errors
    }

    let active = true;
    async function loadProfileAndBoard() {
      try {
        await ensureDatabaseSeeded();
        const [latestProfile, savedCategories, savedCards, savedContacts] =
          await Promise.all([
            getLatestValidEyeGazeProfile(),
            db.categories.orderBy("order").toArray(),
            db.cards.orderBy("order").toArray(),
            db.emergencyContacts.orderBy("order").toArray(),
          ]);
        if (!active) return;
        if (!latestProfile) {
          router.replace("/eye-gaze");
          return;
        }
        setProfile(latestProfile);
        // Only override binocular default if squint/head-pose was detected; older "left"/"right" profiles upgrade to binocular
        const detected = latestProfile.recommendedMode;
        if (detected === "squint-single" || detected === "head-pose" || detected === "binocular") {
          setEyeMode(detected);
        } else {
          setEyeMode("binocular");
        }
        setCategories(savedCategories);
        setCards(savedCards);
        setContacts(
          savedContacts.length ? savedContacts : DEFAULT_EMERGENCY_CONTACTS
        );
        setProfileChecked(true);
      } catch (error) {
        if (active) {
          setProfileError(
            error instanceof Error
              ? error.message
              : "The saved calibration could not be loaded."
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

  const activateCard = useCallback(
    (card: AACCard, triggerLabel: string) => {
      useTapTalkStore.getState().addToSentence(card);
      const current = useTapTalkStore.getState();
      const phrase = getLocalizedText(card.phrase ?? card.label, current.language);
      if (current.speech.speakOnTap || triggerLabel !== "Touch") {
        speakText(phrase, current.speech, current.language);
      }
      setLastConfirmed(
        `${getLocalizedText(card.label, current.language)} (${triggerLabel})`
      );
      activationLatchRef.current = card.id;
      lastActivatedAtRef.current = performance.now();
      dwellStartRef.current = null;
      setDwellProgress(1);

      const isEmergency =
        card.id === "need-help" ||
        card.id === "need-pain" ||
        card.label.en.toLowerCase().includes("help") ||
        card.label.en.toLowerCase().includes("pain") ||
        card.label.en.toLowerCase().includes("doctor");
      setAlertTrigger({
        needLabel: getLocalizedText(card.label, current.language),
        spokenMessage: phrase,
        chimePattern: isEmergency ? "emergency" : "urgent",
        source: triggerLabel,
        triggeredAt: Date.now(),
      });
    },
    []
  );

  // Throttled ~20 FPS calm pointer interpolation loop (reduces jitter & visual speed)
  useEffect(() => {
    let rafId = 0;
    let curr: { x: number; y: number } | null = null;
    let lastFrameAt = 0;
    const step = (now: number) => {
      if (now - lastFrameAt >= POINTER_FRAME_INTERVAL_MS) {
        lastFrameAt = now;
        const target = cursorTargetRef.current;
        const el = cursorDomRef.current;
        if (target && el) {
          if (!curr) {
            curr = { ...target };
          } else {
            curr.x += (target.x - curr.x) * 0.16;
            curr.y += (target.y - curr.y) * 0.16;
          }
          el.style.transform = `translate3d(${curr.x - 12}px, ${curr.y - 12}px, 0)`;
        } else {
          curr = null;
        }
      }
      rafId = window.requestAnimationFrame(step);
    };
    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  // Recenter head-pose origin whenever switching into head-pose mode
  useEffect(() => {
    headOriginRef.current = null;
    gazeFilterXRef.current?.reset();
    gazeFilterYRef.current?.reset();
    smoothedPosRef.current = null;
  }, [eyeMode]);

  useEffect(() => {
    const sample = camera.sample;
    if (
      !profile ||
      camera.status !== "ready" ||
      camera.stale ||
      !sample ||
      !gridRef.current
    ) {
      dwellStartRef.current = null;
      blinkStartedAtRef.current = null;
      blinkTargetCardIdRef.current = null;
      blinkFiredForClosureRef.current = false;
      setBlinkDetected(false);
      setFocusedCardId(null);
      setDwellProgress(0);
      setGazePosition(null);
      return;
    }

    // 1. Update rolling open-eye baseline & sustained intentional blink detection (>= 220ms)
    const openCandidate = Math.max(sample.leftOpenRatio, sample.rightOpenRatio);
    if (
      openCandidate > 0.07 &&
      sample.leftBlinkScore < 0.25 &&
      sample.rightBlinkScore < 0.25
    ) {
      baselineOpenRef.current =
        baselineOpenRef.current * 0.9 + openCandidate * 0.1;
    }

    const blinkingNow = isSelectedEyeBlinking(
      sample,
      eyeMode,
      baselineOpenRef.current
    );
    const now = performance.now();
    if (blinkingNow) {
      if (blinkStartedAtRef.current === null) {
        // Capture the focused tile right at blink onset before eyelid closure shifts iris
        blinkStartedAtRef.current = now;
        blinkFiredForClosureRef.current = false;
        blinkTargetCardIdRef.current =
          now - lastLockedAtRef.current < 2500 ? lastLockedCardRef.current : null;
      }
      const blinkHeldMs = now - blinkStartedAtRef.current;
      const isIntentional =
        blinkHeldMs >= INTENTIONAL_BLINK_MIN_MS &&
        blinkHeldMs <= INTENTIONAL_BLINK_MAX_MS;
      setBlinkDetected(isIntentional);

      const lockedId = blinkTargetCardIdRef.current;
      if (
        confirmMode === "blink" &&
        isIntentional &&
        !blinkFiredForClosureRef.current &&
        lockedId &&
        now - lastActivatedAtRef.current > EYE_GAZE_CONFIG.dwellCooldownMs
      ) {
        const lockedCard = visibleCards.find((c) => c.id === lockedId);
        if (lockedCard) {
          blinkFiredForClosureRef.current = true;
          activateCard(lockedCard, getModeLabel(eyeMode));
        }
      }
      return;
    } else {
      blinkStartedAtRef.current = null;
      blinkTargetCardIdRef.current = null;
      blinkFiredForClosureRef.current = false;
      setBlinkDetected(false);
    }

    // 2. Compute raw screen coordinate based on auto-detected algorithm mode
    let rawX: number;
    let rawY: number;

    if (eyeMode === "head-pose") {
      if (!headOriginRef.current) {
        headOriginRef.current = { yaw: sample.headYaw, pitch: sample.headPitch };
      }
      const dx = sample.headYaw - headOriginRef.current.yaw;
      const dy = sample.headPitch - headOriginRef.current.pitch;
      const normX = 0.5 - dx * 3.8;
      const normY = 0.5 + dy * 4.2;
      rawX = Math.max(0, Math.min(window.innerWidth, normX * window.innerWidth));
      rawY = Math.max(0, Math.min(window.innerHeight, normY * window.innerHeight));
    } else {
      if (sample.quality < 0.25) return;
      const input = getActiveGazeInput(sample, eyeMode);
      if (!input) return;
      const mapped = mapGazeWithProfile(profile, input);
      // Compensate head translation relative to calibration baseline so posture shifts stay accurate
      const headCompX = profile.baselineHead
        ? (sample.faceCenterX - profile.baselineHead.x) * 1.15
        : 0;
      const headCompY = profile.baselineHead
        ? -(sample.faceCenterY - profile.baselineHead.y) * 1.15
        : 0;
      const normX = mapped.x + headCompX + driftOffset.dx;
      const normY = mapped.y + headCompY + driftOffset.dy;
      // Map calibrated gaze [0.12 .. 0.88] onto the visible viewport intersection of the grid
      // so every core tile and custom added sub-grid tile can be hit-tested reliably.
      const gridBounds = gridRef.current.getBoundingClientRect();
      const minX = Math.max(8, gridBounds.left + 28);
      const maxX = Math.min(window.innerWidth - 8, gridBounds.right - 28);
      const minY = Math.max(8, gridBounds.top + 28);
      const maxY = Math.min(window.innerHeight - 8, gridBounds.bottom - 28);
      const relX = Math.max(0, Math.min(1, (normX - 0.12) / 0.76));
      const relY = Math.max(0, Math.min(1, (normY - 0.12) / 0.76));
      rawX = minX + relX * Math.max(40, maxX - minX);
      rawY = minY + relY * Math.max(40, maxY - minY);
    }

    // 3. 5-frame sliding median + One-Euro + 22px micro-saccade deadzone
    medianWindowRef.current.push({ x: rawX, y: rawY });
    if (medianWindowRef.current.length > MEDIAN_WINDOW) {
      medianWindowRef.current.shift();
    }
    const xs = [...medianWindowRef.current].map((p) => p.x).sort((a, b) => a - b);
    const ys = [...medianWindowRef.current].map((p) => p.y).sort((a, b) => a - b);
    const mid = Math.floor(xs.length / 2);
    const medX = xs[mid];
    const medY = ys[mid];

    const fx = gazeFilterXRef.current!.filter(medX, sample.timestamp);
    const fy = gazeFilterYRef.current!.filter(medY, sample.timestamp);
    const prev = smoothedPosRef.current;
    let x = fx;
    let y = fy;
    if (prev && Math.hypot(fx - prev.x, fy - prev.y) < DEADZONE_PX) {
      x = prev.x;
      y = prev.y;
    } else {
      smoothedPosRef.current = { x: fx, y: fy };
    }
    setGazePosition({ x, y });
    cursorTargetRef.current = { x, y };

    // 4. Hit-test divided grid cell with lock grace period
    const bounds = gridRef.current.getBoundingClientRect();
    if (x < bounds.left || x >= bounds.right || y < bounds.top || y >= bounds.bottom) {
      if (performance.now() - lastLockedAtRef.current > LOCK_GRACE_MS) {
        dwellStartRef.current = null;
        activationLatchRef.current = null;
        setFocusedCardId(null);
        setDwellProgress(0);
      }
      return;
    }

    const element = document.elementFromPoint(x, y);
    const button = element?.closest<HTMLButtonElement>("[data-gaze-card-id]");
    const cardId = button?.dataset.gazeCardId;
    const card = cardId
      ? visibleCards.find((candidate) => candidate.id === cardId)
      : undefined;

    if (!card) {
      if (performance.now() - lastLockedAtRef.current > LOCK_GRACE_MS) {
        dwellStartRef.current = null;
        setFocusedCardId(null);
        setDwellProgress(0);
      }
      return;
    }

    // Gentle magnetic snap (35%) toward the locked cell center for calm RealEye-style lock
    if (button) {
      const rect = button.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const snapped = {
        x: x * 0.65 + cx * 0.35,
        y: y * 0.65 + cy * 0.35,
      };
      setGazePosition(snapped);
      cursorTargetRef.current = snapped;
    }

    lastLockedCardRef.current = card.id;
    lastLockedAtRef.current = performance.now();
    setFocusedCardId(card.id);

    if (confirmMode === "blink") {
      // In blink-confirm mode, simply lock smoothly onto the tile and wait for the blink!
      setDwellProgress(1);
      return;
    }

    // Optional Dwell Auto-Select mode
    if (activationLatchRef.current === card.id) {
      setDwellProgress(1);
      return;
    }
    if (activationLatchRef.current && activationLatchRef.current !== card.id) {
      activationLatchRef.current = null;
    }
    if (
      performance.now() - lastActivatedAtRef.current <
      EYE_GAZE_CONFIG.dwellCooldownMs
    ) {
      dwellStartRef.current = null;
      setDwellProgress(0);
      return;
    }
    if (focusedCardId !== card.id || dwellStartRef.current === null) {
      dwellStartRef.current = performance.now();
      setDwellProgress(0);
      return;
    }

    const progress = Math.min(
      1,
      (performance.now() - dwellStartRef.current) / accessibility.dwellTimeMs
    );
    setDwellProgress(progress);
    if (progress >= 1) {
      activateCard(card, "Gaze Dwell");
    }
  }, [
    accessibility.dwellTimeMs,
    activateCard,
    camera.sample,
    camera.stale,
    camera.status,
    confirmMode,
    driftOffset.dx,
    driftOffset.dy,
    eyeMode,
    focusedCardId,
    profile,
    visibleCards,
  ]);

  function recenterGazeToGridCenter() {
    if (!profile || !camera.sample || !gridRef.current) return;
    const input = getActiveGazeInput(camera.sample, eyeMode);
    if (!input) return;
    const mapped = mapGazeWithProfile(profile, input);
    setDriftOffset({
      dx: 0.5 - mapped.x,
      dy: 0.5 - mapped.y,
    });
  }

  function speakSentence() {
    const current = useTapTalkStore.getState();
    const text = sentenceText(current.sentenceStrip, current.language);
    speakText(text, current.speech, current.language);
  }

  async function handleAddCustomNeed() {
    const label = newNeedLabel.trim();
    if (!label) return;
    const newCard: AACCard = {
      id: `custom-${Date.now()}`,
      categoryId: selectedCategoryId === "__all__" ? "quick" : selectedCategoryId,
      label: { en: label },
      phrase: { en: newNeedPhrase.trim() || `I need ${label.toLowerCase()}.` },
      emoji: newNeedEmoji.trim() || "🫶",
      order: cards.length + 1,
      usageCount: 0,
      isQuickNeed: newNeedIsAlert,
    };
    await db.cards.put(newCard);
    setCards((prev) => [...prev, newCard]);
    setNewNeedLabel("");
    setNewNeedPhrase("");
    setNewNeedEmoji("🫶");
    setNewNeedIsAlert(true);
    setShowAddNeed(false);
  }

  function beginRecalibration() {
    camera.stop();
    sessionStorage.setItem("taptalk_eye_gaze_setup_started", "true");
    sessionStorage.setItem("taptalk_eye_gaze_return_path", "/eye-gaze");
    router.push("/eye-gaze/calibrate");
  }

  if (!profileChecked) {
    return (
      <main
        className="flex min-h-screen items-center justify-center bg-cloud p-6 text-pine font-semibold"
        aria-live="polite"
      >
        Loading TapTalk Live Eye-Gaze Studio…
      </main>
    );
  }

  if (profileError || !profile) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-cloud p-6 text-pine">
        <div className="max-w-xl rounded-3xl border border-cloud-border bg-white p-8 shadow-sm">
          <h1 className="font-display text-2xl font-extrabold">
            Eye-gaze profile unavailable
          </h1>
          <p className="mt-3 text-sm text-pine/75" role="alert">
            {profileError ?? "No verified profile is available yet."}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/eye-gaze/calibrate"
              className="inline-flex min-h-11 items-center rounded-xl bg-pine px-5 text-sm font-extrabold text-cloud"
            >
              Run Calibration
            </Link>
            <Link
              href="/board"
              className="inline-flex min-h-11 items-center rounded-xl border border-cloud-border px-5 text-sm font-bold text-pine"
            >
              Use Touch Board
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const trackingOn = camera.status === "ready";
  const qualityPct =
    camera.sample && !camera.stale
      ? Math.round(camera.sample.quality * 100)
      : 0;
  const lockedCard = visibleCards.find((c) => c.id === focusedCardId);

  return (
    <main
      data-contrast={accessibility.contrast}
      className="min-h-screen bg-cloud text-pine"
    >
      {/* Top Studio Header */}
      <header className="sticky top-0 z-40 border-b border-cloud-border bg-cloud/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              className="rounded-xl bg-pine px-3 py-1.5 font-mono text-[10px] font-bold uppercase tracking-widest text-mint transition hover:bg-pine-2"
            >
              ← Dashboard
            </Link>
            <div>
              <h1 className="font-display text-lg font-extrabold leading-tight sm:text-xl">
                Live Eye-Gaze Studio
              </h1>
              <p className="text-[11px] font-medium text-pine/65">
                TapTalk — Powered By Blink • Look to lock, blink to confirm
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Language"
              className="h-9 rounded-xl border border-cloud-border bg-white px-3 text-xs font-extrabold text-pine"
              value={language}
              onChange={(event) =>
                useTapTalkStore
                  .getState()
                  .setLanguage(event.target.value as LanguageCode)
              }
            >
              {LANGUAGES.map((code) => (
                <option key={code} value={code}>
                  {code.toUpperCase()}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={recenterGazeToGridCenter}
              disabled={!trackingOn || !camera.sample}
              title="Look at the center of the grid and click to remove any sitting/angle drift"
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-mint/60 bg-mint/15 px-3 text-xs font-extrabold text-pine hover:bg-mint disabled:opacity-40"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Zero Center Drift</span>
            </button>
            <button
              type="button"
              onClick={beginRecalibration}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-cloud-border bg-white px-3 text-xs font-bold text-pine hover:border-pine"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Recalibrate</span>
            </button>
            <Link
              href="/alerts"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-pine px-3 text-xs font-extrabold text-mint hover:bg-pine-2"
            >
              <BellRing className="h-3.5 w-3.5" />
              <span>Alerts ({contacts.length})</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Split-Screen Workspace: Camera LEFT + Emotions/Needs Grid RIGHT */}
      <div className="mx-auto grid max-w-[1440px] gap-6 px-4 py-5 sm:px-6 lg:grid-cols-[360px_minmax(0,1fr)] xl:grid-cols-[390px_minmax(0,1fr)]">
        {/* LEFT SIDE: Camera Feed, Eye Mode, Telemetry & Sentence */}
        <aside className="flex flex-col gap-4 lg:sticky lg:top-[76px] lg:self-start">
          {/* Camera Panel */}
          <section className="overflow-hidden rounded-3xl bg-pine text-cloud shadow-lg">
            <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#030d0a]">
              <video
                ref={videoRef}
                muted
                autoPlay
                playsInline
                aria-label="Live mirrored eye-tracking camera preview"
                className={`h-full w-full object-cover ${
                  trackingOn || camera.status === "paused"
                    ? "scale-x-[-1]"
                    : "hidden"
                }`}
              />
              {!trackingOn && camera.status !== "paused" && (
                <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center text-cloud/70">
                  <Eye className="h-9 w-9 text-mint/70" />
                  <p className="text-sm font-bold">Camera Ready</p>
                  <p className="text-xs text-cloud/55">
                    Start eye tracking to lock onto needs &amp; emotions on the right.
                  </p>
                </div>
              )}

              {/* Live Overlay Badges */}
              <div className="absolute left-3 top-3 flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-pine/90 px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-mint backdrop-blur">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      trackingOn ? "animate-pulse bg-mint" : "bg-cloud/40"
                    }`}
                  />
                  {trackingOn ? "LIVE" : "LOCAL"}
                </span>
                {blinkDetected && (
                  <span className="rounded-full bg-mint px-2.5 py-1 font-mono text-[10px] font-extrabold uppercase text-pine">
                    BLINK CONFIRMED
                  </span>
                )}
              </div>

              {trackingOn && (
                <div className="absolute inset-x-3 bottom-3 rounded-xl bg-pine/85 px-3 py-2 backdrop-blur">
                  <div className="flex items-center justify-between font-mono text-[10px] font-bold uppercase text-cloud/85">
                    <span>Quality</span>
                    <span className="text-mint">{qualityPct}%</span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-cloud/15">
                    <div
                      className="h-full rounded-full bg-mint transition-all duration-150"
                      style={{ width: `${qualityPct}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-4 p-4">
              {/* Camera Controls */}
              <div className="flex flex-wrap gap-2">
                {!trackingOn && camera.status !== "paused" && (
                  <button
                    type="button"
                    onClick={() =>
                      void camera.start(
                        camera.devices.length === 0
                          ? profile.cameraDeviceId
                          : camera.devices.some(
                              (d) => d.deviceId === profile.cameraDeviceId
                            )
                          ? profile.cameraDeviceId
                          : null
                      )
                    }
                    className="inline-flex h-10 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-mint px-4 text-xs font-extrabold text-pine transition hover:brightness-105"
                  >
                    <Play className="h-3.5 w-3.5" />
                    <span>Start Eye Tracking</span>
                  </button>
                )}
                {trackingOn && (
                  <button
                    type="button"
                    onClick={() => camera.pause()}
                    className="inline-flex h-10 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-pine-2 px-4 text-xs font-bold text-cloud hover:bg-pine-3"
                  >
                    <Pause className="h-3.5 w-3.5 text-mint" />
                    <span>Pause</span>
                  </button>
                )}
                {camera.status === "paused" && (
                  <button
                    type="button"
                    onClick={() => camera.resume()}
                    className="inline-flex h-10 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-mint px-4 text-xs font-extrabold text-pine"
                  >
                    <Play className="h-3.5 w-3.5" />
                    <span>Resume</span>
                  </button>
                )}
                {camera.status !== "idle" && (
                  <button
                    type="button"
                    onClick={() => camera.stop()}
                    className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-cloud/20 px-3 text-xs font-bold text-cloud/85 hover:border-red-400 hover:text-red-300"
                  >
                    <Square className="h-3.5 w-3.5" />
                    <span>Stop</span>
                  </button>
                )}
              </div>

              {/* Auto-Adapted Algorithm Profile (trained automatically during calibration) */}
              <div className="space-y-1.5 border-t border-cloud/15 pt-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-cloud/60">
                    Auto-Adapted Engine
                  </span>
                  <span className="rounded-full bg-mint/20 px-2 py-0.5 font-mono text-[9px] font-extrabold uppercase text-mint">
                    Algorithm Selected
                  </span>
                </div>
                <div className="rounded-xl bg-pine-2/80 px-3 py-2.5">
                  <p className="text-xs font-extrabold text-mint">
                    {getModeLabel(eyeMode)}
                  </p>
                  <p className="mt-0.5 text-[11px] text-cloud/70">
                    Center-camera tracking trained to your eye openness &amp;
                    blink pattern during calibration.
                  </p>
                </div>
              </div>

              {/* Confirm Method Toggle */}
              <div className="flex items-center justify-between gap-2 border-t border-cloud/15 pt-3">
                <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-cloud/60">
                  Confirm Action
                </span>
                <div className="flex rounded-xl bg-pine-2 p-0.5">
                  <button
                    type="button"
                    onClick={() => setConfirmMode("blink")}
                    className={`cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-extrabold transition ${
                      confirmMode === "blink"
                        ? "bg-mint text-pine"
                        : "text-cloud/75 hover:text-cloud"
                    }`}
                  >
                    Blink
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmMode("dwell")}
                    className={`cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-extrabold transition ${
                      confirmMode === "dwell"
                        ? "bg-mint text-pine"
                        : "text-cloud/75 hover:text-cloud"
                    }`}
                  >
                    Dwell
                  </button>
                </div>
              </div>

              {/* Live Lock Telemetry */}
              <div className="grid grid-cols-2 gap-2 border-t border-cloud/15 pt-3 text-xs">
                <div className="rounded-xl bg-pine-2/60 px-3 py-2">
                  <p className="font-mono text-[10px] uppercase text-cloud/55">
                    Locked Tile
                  </p>
                  <p className="mt-0.5 truncate font-extrabold text-mint">
                    {lockedCard
                      ? getLocalizedText(lockedCard.label, language)
                      : "Look at a tile"}
                  </p>
                </div>
                <div className="rounded-xl bg-pine-2/60 px-3 py-2">
                  <p className="font-mono text-[10px] uppercase text-cloud/55">
                    Last Confirmed
                  </p>
                  <p className="mt-0.5 truncate font-bold text-cloud">
                    {lastConfirmed ?? "—"}
                  </p>
                </div>
              </div>

              {camera.error && (
                <p
                  role="alert"
                  className="rounded-xl border border-red-400/40 bg-red-500/10 p-2.5 text-xs font-semibold text-red-200"
                >
                  {camera.error}
                </p>
              )}
            </div>
          </section>

          {/* Compact Sentence Strip */}
          <section className="rounded-3xl border border-cloud-border bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-sm font-extrabold text-pine">
                Your Sentence
              </h2>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={speakSentence}
                  disabled={!sentence}
                  className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg bg-pine px-3 text-xs font-extrabold text-mint disabled:opacity-40"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  <span>Speak</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    useTapTalkStore.getState().removeLastFromSentence()
                  }
                  disabled={sentenceStrip.length === 0}
                  aria-label="Undo last card"
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-cloud-border text-pine disabled:opacity-40"
                >
                  <Undo2 className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => useTapTalkStore.getState().clearSentence()}
                  disabled={sentenceStrip.length === 0}
                  aria-label="Clear sentence"
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-cloud-border text-pine disabled:opacity-40"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            <div className="mt-2.5 flex min-h-12 flex-wrap items-center gap-1.5 rounded-2xl border border-dashed border-pine/20 bg-cloud/70 p-2.5">
              {sentenceStrip.length ? (
                sentenceStrip.map((card, index) => (
                  <span
                    key={`${card.id}-${index}`}
                    className="rounded-lg bg-white px-2.5 py-1 text-xs font-bold text-pine shadow-sm"
                  >
                    {card.emoji ?? "💬"} {getLocalizedText(card.label, language)}
                  </span>
                ))
              ) : (
                <span className="text-xs text-pine/55">
                  Look at any tile &amp; blink to speak…
                </span>
              )}
            </div>
          </section>
        </aside>

        {/* RIGHT SIDE: Divided RealEye-Style Emotions & Needs Grid */}
        <section className="flex flex-col gap-4">
          {/* Category Filter Strip */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-cloud-border bg-white p-4 shadow-sm">
            <nav
              className="flex flex-wrap gap-2"
              aria-label="Emotions and needs categories"
            >
              <button
                type="button"
                onClick={() => setSelectedCategoryId("__all__")}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
                  selectedCategoryId === "__all__"
                    ? "bg-pine text-mint"
                    : "border border-cloud-border bg-cloud text-pine hover:border-pine/40"
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                <span>All Needs &amp; Emotions ({cards.length})</span>
              </button>
              {categories.map((category) => {
                const active = selectedCategoryId === category.id;
                return (
                  <button
                    type="button"
                    key={category.id}
                    onClick={() => setSelectedCategoryId(category.id)}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
                      active
                        ? "bg-pine text-mint"
                        : "border border-cloud-border bg-cloud text-pine hover:border-pine/40"
                    }`}
                  >
                    <CategoryIcon name={category.icon} />
                    <span>{getLocalizedText(category.label, language)}</span>
                  </button>
                );
              })}
            </nav>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowAddNeed((prev) => !prev)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-mint px-3.5 py-2 text-xs font-extrabold text-pine transition hover:brightness-105"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Need / Emotion</span>
              </button>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-mint/20 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-pine">
                <Sparkles className="h-3 w-3 text-pine-3" />
                {confirmMode === "blink" ? "Look → Blink to Confirm" : "Dwell Auto-Select"}
              </span>
            </div>
          </div>

          {showAddNeed && (
            <div className="rounded-3xl border border-mint/50 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between gap-2 pb-3">
                <h3 className="font-display text-base font-extrabold text-pine">
                  Add Custom Need or Emotion
                </h3>
                <button
                  type="button"
                  onClick={() => setShowAddNeed(false)}
                  aria-label="Close form"
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg bg-cloud text-pine hover:bg-pine hover:text-cloud"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                <input
                  type="text"
                  value={newNeedEmoji}
                  onChange={(e) => setNewNeedEmoji(e.target.value)}
                  placeholder="🫶"
                  aria-label="Emoji"
                  className="rounded-xl border border-cloud-border bg-cloud px-3 py-2 text-center text-lg sm:col-span-2"
                />
                <input
                  type="text"
                  value={newNeedLabel}
                  onChange={(e) => setNewNeedLabel(e.target.value)}
                  placeholder="Label (e.g., Back Pain, Cold, Call Mom)"
                  className="rounded-xl border border-cloud-border bg-cloud px-3.5 py-2 text-sm font-semibold text-pine sm:col-span-4"
                />
                <input
                  type="text"
                  value={newNeedPhrase}
                  onChange={(e) => setNewNeedPhrase(e.target.value)}
                  placeholder="Spoken phrase (optional)"
                  className="rounded-xl border border-cloud-border bg-cloud px-3.5 py-2 text-sm text-pine sm:col-span-4"
                />
                <button
                  type="button"
                  onClick={() => void handleAddCustomNeed()}
                  disabled={!newNeedLabel.trim()}
                  className="cursor-pointer rounded-xl bg-pine px-4 py-2 text-xs font-extrabold text-mint disabled:opacity-40 sm:col-span-2"
                >
                  Save Tile
                </button>
              </div>
              <label className="mt-3 inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-pine/75">
                <input
                  type="checkbox"
                  checked={newNeedIsAlert}
                  onChange={(e) => setNewNeedIsAlert(e.target.checked)}
                  className="accent-pine"
                />
                Trigger emergency caregiver alarm when blinked/selected
              </label>
            </div>
          )}

          {/* RealEye-Divided Tracking Grid */}
          {/* Unified Gaze Grid: Core Needs & Emotions + Custom Added Sub-Grid */}
          <div ref={gridRef} className="space-y-6">
            <div
              role="group"
              aria-label="Core emotions and needs eye-gaze grid"
              className="grid grid-cols-2 gap-4 sm:grid-cols-3"
            >
              {coreCards.map((card, index) => {
                const focused = focusedCardId === card.id;
                const isEmergency =
                  card.id === "need-help" || card.id === "need-pain";
                return (
                  <button
                    type="button"
                    key={card.id}
                    data-gaze-card-id={card.id}
                    onClick={() => activateCard(card, "Touch")}
                    className={`group relative flex min-h-[155px] cursor-pointer flex-col items-center justify-center gap-2.5 overflow-hidden rounded-3xl border-2 p-4 text-center transition-all duration-150 sm:min-h-[175px] ${
                      focused
                        ? "scale-[1.02] border-mint bg-pine text-cloud shadow-xl shadow-pine/20 ring-4 ring-mint/40"
                        : isEmergency
                        ? "border-amber-300/80 bg-white text-pine hover:border-pine"
                        : "border-cloud-border bg-white text-pine hover:border-pine/50 hover:shadow-md"
                    }`}
                  >
                    <span
                      className={`absolute left-3 top-2.5 font-mono text-[10px] font-bold ${
                        focused ? "text-mint" : "text-pine/35"
                      }`}
                    >
                      {String(index + 1).padStart(2, "0")}
                    </span>

                    {isEmergency && (
                      <span
                        className={`absolute right-3 top-2.5 rounded-full px-2 py-0.5 font-mono text-[9px] font-bold uppercase ${
                          focused
                            ? "bg-mint text-pine"
                            : "bg-amber-100 text-amber-900"
                        }`}
                      >
                        Alert
                      </span>
                    )}

                    {focused && (
                      <span className="absolute right-3 top-2.5 inline-flex items-center gap-1 rounded-full bg-mint px-2 py-0.5 font-mono text-[9px] font-extrabold uppercase text-pine">
                        <CheckCircle2 className="h-3 w-3" />
                        {confirmMode === "blink" ? "Blink Now" : "Locking"}
                      </span>
                    )}

                    <span
                      aria-hidden="true"
                      className="text-4xl transition-transform group-hover:scale-110"
                    >
                      {card.emoji ?? "💬"}
                    </span>
                    <span className="font-display text-base font-extrabold leading-tight">
                      {getLocalizedText(card.label, language)}
                    </span>

                    <span
                      aria-hidden="true"
                      className={`absolute inset-x-0 bottom-0 h-1.5 origin-left transition-transform duration-100 ${
                        focused ? "bg-mint" : "bg-transparent"
                      }`}
                      style={{
                        transform: `scaleX(${focused ? dwellProgress : 0})`,
                      }}
                    />
                  </button>
                );
              })}
            </div>

            {customSubGridCards.length > 0 && (
              <div className="space-y-3 rounded-3xl border-2 border-dashed border-mint/60 bg-white/75 p-4">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-pine">
                    Custom Sub-Grid • Added Needs &amp; Emotions (
                    {customSubGridCards.length})
                  </span>
                  <span className="rounded-full bg-mint/20 px-2.5 py-0.5 font-mono text-[10px] font-bold text-pine">
                    Gaze &amp; Blink Ready
                  </span>
                </div>
                <div
                  role="group"
                  aria-label="Custom sub-grid emotions and needs"
                  className="grid grid-cols-2 gap-4 sm:grid-cols-3"
                >
                  {customSubGridCards.map((card, index) => {
                    const focused = focusedCardId === card.id;
                    return (
                      <button
                        type="button"
                        key={card.id}
                        data-gaze-card-id={card.id}
                        onClick={() => activateCard(card, "Touch")}
                        className={`group relative flex min-h-[145px] cursor-pointer flex-col items-center justify-center gap-2.5 overflow-hidden rounded-3xl border-2 p-4 text-center transition-all duration-150 ${
                          focused
                            ? "scale-[1.02] border-mint bg-pine text-cloud shadow-xl shadow-pine/20 ring-4 ring-mint/40"
                            : "border-mint/50 bg-white text-pine hover:border-pine"
                        }`}
                      >
                        <span
                          className={`absolute left-3 top-2.5 font-mono text-[10px] font-bold ${
                            focused ? "text-mint" : "text-pine/40"
                          }`}
                        >
                          C{index + 1}
                        </span>
                        <span aria-hidden="true" className="text-4xl">
                          {card.emoji ?? "🫶"}
                        </span>
                        <span className="font-display text-base font-extrabold leading-tight">
                          {getLocalizedText(card.label, language)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-pine/60">
            <span className="inline-flex items-center gap-1.5">
              <Activity className="h-3.5 w-3.5 text-pine-3" />
              Grid-mapped 6-term polynomial + head compensation + 60fps RealEye
              glide
            </span>
            <span>
              Mean error: {Math.round(profile.verification.meanErrorPx)} px
            </span>
          </div>
        </section>
      </div>

      {/* Ultra-smooth 60fps RealEye-Style GPU Gaze Cursor */}
      {gazePosition && trackingOn && !camera.stale && (
        <div
          ref={cursorDomRef}
          aria-hidden="true"
          className={`pointer-events-none fixed left-0 top-0 z-50 h-6 w-6 rounded-full border-[3px] border-white shadow-[0_0_0_3px_#061814] will-change-transform ${
            blinkDetected ? "scale-125 bg-yellow-300" : "bg-mint"
          }`}
          style={{
            transform: `translate3d(${gazePosition.x - 12}px, ${gazePosition.y - 12}px, 0)`,
          }}
        />
      )}

      {/* Caregiver Emergency Alert Overlay (triggered on Help / Pain!) */}
      {alertTrigger && (
        <AlertDispatchOverlay
          alert={alertTrigger}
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
          onDismiss={() => setAlertTrigger(null)}
        />
      )}
    </main>
  );
}

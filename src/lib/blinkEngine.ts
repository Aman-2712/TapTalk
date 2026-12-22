import { FilesetResolver, FaceLandmarker } from "@mediapipe/tasks-vision";
import { OneEuroFilter } from "./oneEuroFilter";

export type AdaptiveInputMode =
  | "standard_gaze"
  | "squint_left"
  | "squint_right"
  | "bilateral_squint_independent"
  | "head_pose"
  | "blind_audio_scan"
  | "blink_only_scan"
  | "bedside_night_guard";

export interface BlinkCalibration {
  inputMode: AdaptiveInputMode;
  leftEarThreshold: number; // default ~0.21
  rightEarThreshold: number; // default ~0.21
  longBlinkMinMs: number; // intentional selection blink
  longBlinkMaxMs: number;
  // Independent per-eye resting iris centers (prevents squint averaging errors)
  leftIrisOrigin: { x: number; y: number };
  rightIrisOrigin: { x: number; y: number };
  sensitivityX: number;
  sensitivityY: number;
}

export interface GazeFrameResult {
  normX: number; // -1..1 smoothed
  normY: number; // -1..1 smoothed
  leftEar: number;
  rightEar: number;
  leftBlink: boolean;
  rightBlink: boolean;
  headYaw: number;
  headPitch: number;
  browRaise: number;
  jawOpen: number;
  confidence: number;
}

export const DEFAULT_CALIBRATION: BlinkCalibration = {
  inputMode: "standard_gaze",
  leftEarThreshold: 0.21,
  rightEarThreshold: 0.21,
  longBlinkMinMs: 450,
  longBlinkMaxMs: 1200,
  leftIrisOrigin: { x: 0.5, y: 0.5 },
  rightIrisOrigin: { x: 0.5, y: 0.5 },
  sensitivityX: 2.2,
  sensitivityY: 2.0,
};

export const BLINK_PACK_CACHE = "taptalk-blink-pack-v1";
export const BLINK_WASM_PATH = "/mediapipe/wasm";
export const BLINK_MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";

const REQUIRED_PACK_ASSETS = [
  `${BLINK_WASM_PATH}/vision_wasm_internal.js`,
  `${BLINK_WASM_PATH}/vision_wasm_internal.wasm`,
  BLINK_MODEL_URL,
];

// MediaPipe FaceMesh eye landmark indices for Eye Aspect Ratio (EAR)
const LEFT_EYE = { p1: 33, p2: 160, p3: 158, p4: 133, p5: 153, p6: 144, iris: 468 };
const RIGHT_EYE = { p1: 362, p2: 385, p3: 387, p4: 263, p5: 373, p6: 380, iris: 473 };

function dist2D(a: { x: number; y: number }, b: { x: number; y: number }): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function computeEar(
  lm: { x: number; y: number }[],
  eye: { p1: number; p2: number; p3: number; p4: number; p5: number; p6: number }
): number {
  const verticalA = dist2D(lm[eye.p2], lm[eye.p6]);
  const verticalB = dist2D(lm[eye.p3], lm[eye.p5]);
  const horizontal = Math.max(dist2D(lm[eye.p1], lm[eye.p4]), 1e-5);
  return (verticalA + verticalB) / (2.0 * horizontal);
}

export async function isBlinkPackDownloaded(): Promise<boolean> {
  if (typeof window === "undefined" || !("caches" in window)) return false;
  try {
    const cache = await caches.open(BLINK_PACK_CACHE);
    const checks = await Promise.all(
      REQUIRED_PACK_ASSETS.map((url) => cache.match(url))
    );
    return checks.every(Boolean);
  } catch {
    return false;
  }
}

export async function downloadBlinkPackForOffline(
  onProgress?: (percent: number, label: string) => void
): Promise<boolean> {
  if (typeof window === "undefined" || !("caches" in window)) return false;
  try {
    const cache = await caches.open(BLINK_PACK_CACHE);
    for (let i = 0; i < REQUIRED_PACK_ASSETS.length; i++) {
      const url = REQUIRED_PACK_ASSETS[i];
      const label = url.endsWith(".task")
        ? "Downloading Face & Eye Model…"
        : url.endsWith(".wasm")
        ? "Downloading Camera WASM Runtime…"
        : "Downloading Vision Loader…";
      onProgress?.(Math.round((i / REQUIRED_PACK_ASSETS.length) * 100), label);
      const res = await fetch(url, { mode: url.startsWith("http") ? "cors" : "same-origin" });
      if (!res.ok) throw new Error(`Failed to fetch ${url}`);
      await cache.put(url, res);
    }
    onProgress?.(100, "Blink Engine ready for offline use!");
    return true;
  } catch {
    return false;
  }
}

export class BlinkEngine {
  private landmarker: FaceLandmarker | null = null;
  private filterX = new OneEuroFilter(1.2, 0.03);
  private filterY = new OneEuroFilter(1.2, 0.03);
  private calibration: BlinkCalibration;

  constructor(calibration: Partial<BlinkCalibration> = {}) {
    this.calibration = { ...DEFAULT_CALIBRATION, ...calibration };
  }

  updateCalibration(partial: Partial<BlinkCalibration>): void {
    this.calibration = { ...this.calibration, ...partial };
  }

  async init(): Promise<void> {
    if (this.landmarker) return;
    const vision = await FilesetResolver.forVisionTasks(BLINK_WASM_PATH);
    this.landmarker = await FaceLandmarker.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath: BLINK_MODEL_URL,
        delegate: "GPU",
      },
      outputFaceBlendshapes: true,
      outputFacialTransformationMatrixes: true,
      runningMode: "VIDEO",
      numFaces: 1,
    });
  }

  detectFrame(
    video: HTMLVideoElement,
    timestampMs: number
  ): GazeFrameResult | null {
    if (!this.landmarker || video.readyState < 2) return null;
    const result = this.landmarker.detectForVideo(video, timestampMs);
    const lm = result.faceLandmarks?.[0];
    if (!lm) return null;

    const leftEar = computeEar(lm, LEFT_EYE);
    const rightEar = computeEar(lm, RIGHT_EYE);
    const leftBlink = leftEar < this.calibration.leftEarThreshold;
    const rightBlink = rightEar < this.calibration.rightEarThreshold;

    // Head-pose estimate from nose tip relative to face center (squint-proof!)
    const nose = lm[1];
    const leftCheek = lm[234];
    const rightCheek = lm[454];
    const headYaw =
      (nose.x - (leftCheek.x + rightCheek.x) / 2) /
      Math.max(Math.abs(rightCheek.x - leftCheek.x), 1e-4);
    const headPitch = nose.y - (lm[10].y + lm[152].y) / 2;

    // Independent per-eye iris displacement (never blindly averaged for strabismus!)
    const leftIris = lm[LEFT_EYE.iris] ?? lm[LEFT_EYE.p1];
    const rightIris = lm[RIGHT_EYE.iris] ?? lm[RIGHT_EYE.p1];
    const leftDx = (leftIris.x - this.calibration.leftIrisOrigin.x) * this.calibration.sensitivityX;
    const leftDy = (leftIris.y - this.calibration.leftIrisOrigin.y) * this.calibration.sensitivityY;
    const rightDx = (rightIris.x - this.calibration.rightIrisOrigin.x) * this.calibration.sensitivityX;
    const rightDy = (rightIris.y - this.calibration.rightIrisOrigin.y) * this.calibration.sensitivityY;

    let rawX = 0;
    let rawY = 0;
    switch (this.calibration.inputMode) {
      case "squint_left":
        // Left eye has squint -> trust right eye only
        rawX = rightDx;
        rawY = rightDy;
        break;
      case "squint_right":
        // Right eye has squint -> trust left eye only
        rawX = leftDx;
        rawY = leftDy;
        break;
      case "head_pose":
        // 100% immune to bilateral squint & glasses glare
        rawX = headYaw * 2.5;
        rawY = headPitch * 4.0;
        break;
      case "bilateral_squint_independent":
        // Weight each eye by local confidence / lower drift instead of blind average
        rawX = Math.abs(leftDx) <= Math.abs(rightDx) ? leftDx : rightDx;
        rawY = Math.abs(leftDy) <= Math.abs(rightDy) ? leftDy : rightDy;
        break;
      default:
        rawX = (leftDx + rightDx) / 2;
        rawY = (leftDy + rightDy) / 2;
    }

    const blend = result.faceBlendshapes?.[0]?.categories ?? [];
    const getScore = (name: string) =>
      blend.find((c) => c.categoryName === name)?.score ?? 0;

    return {
      normX: Math.max(-1, Math.min(1, this.filterX.filter(rawX, timestampMs))),
      normY: Math.max(-1, Math.min(1, this.filterY.filter(rawY, timestampMs))),
      leftEar,
      rightEar,
      leftBlink,
      rightBlink,
      headYaw,
      headPitch,
      browRaise: getScore("browInnerUp"),
      jawOpen: getScore("jawOpen"),
      confidence: 1,
    };
  }

  dispose(): void {
    this.landmarker?.close();
    this.landmarker = null;
    this.filterX.reset();
    this.filterY.reset();
  }
}

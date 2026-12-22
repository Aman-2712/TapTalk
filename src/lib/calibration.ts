import type { AdaptiveInputMode } from "./blinkEngine";

export interface NormPoint {
  x: number; // 0..1 screen fraction
  y: number; // 0..1 screen fraction
}

export interface CalibrationSample {
  target: NormPoint; // where the user looked on screen (0..1)
  leftIris: NormPoint; // normalized iris coords from MediaPipe
  rightIris: NormPoint;
  headPose: NormPoint; // yaw/pitch normalized
}

export interface AffineModel {
  // Predicts screen x = wx[0] + wx[1]*fx + wx[2]*fy
  wx: [number, number, number];
  // Predicts screen y = wy[0] + wy[1]*fx + wy[2]*fy
  wy: [number, number, number];
}

export interface AccuracyMetrics {
  meanErrorPx: number; // Accuracy [px] — mean Euclidean distance
  precisionPx: number; // Precision [px] — std dev of Euclidean distances
  within150PxPct: number; // % of fixations within 150px
  samplesCount: number;
  grade: "Excellent" | "Good" | "Fair" | "Needs Recalibration";
}

export interface SavedCalibrationBundle {
  createdAt: number;
  viewport: { width: number; height: number };
  recommendedMode: AdaptiveInputMode;
  models: {
    leftEye: AffineModel;
    rightEye: AffineModel;
    headPose: AffineModel;
  };
  validation: {
    active: AccuracyMetrics;
    leftEyePx: number;
    rightEyePx: number;
    headPosePx: number;
  };
}

export const CALIBRATION_STORAGE_KEY = "taptalk-blink-calibration-v1";

/**
 * Standard 9-point webcam calibration layout (3×3 grid with safe margins).
 */
export const CALIBRATION_TARGETS_9: NormPoint[] = [
  { x: 0.12, y: 0.16 },
  { x: 0.5, y: 0.16 },
  { x: 0.88, y: 0.16 },
  { x: 0.12, y: 0.5 },
  { x: 0.5, y: 0.5 },
  { x: 0.88, y: 0.5 },
  { x: 0.12, y: 0.84 },
  { x: 0.5, y: 0.84 },
  { x: 0.88, y: 0.84 },
];

/**
 * 5-point validation test layout (shuffled feel covering center + quadrants).
 */
export const VALIDATION_TARGETS_5: NormPoint[] = [
  { x: 0.28, y: 0.32 },
  { x: 0.72, y: 0.32 },
  { x: 0.5, y: 0.52 },
  { x: 0.28, y: 0.72 },
  { x: 0.72, y: 0.72 },
];

/**
 * Solves a 3×3 linear system A * x = b using Gaussian elimination with partial pivoting.
 */
function solve3x3(A: number[][], b: number[]): [number, number, number] {
  const M = A.map((row, i) => [...row, b[i]]);
  for (let col = 0; col < 3; col++) {
    let maxRow = col;
    for (let r = col + 1; r < 3; r++) {
      if (Math.abs(M[r][col]) > Math.abs(M[maxRow][col])) maxRow = r;
    }
    [M[col], M[maxRow]] = [M[maxRow], M[col]];
    const pivot = M[col][col];
    if (Math.abs(pivot) < 1e-9) return [0.5, 0, 0];
    for (let j = col; j < 4; j++) M[col][j] /= pivot;
    for (let r = 0; r < 3; r++) {
      if (r === col) continue;
      const factor = M[r][col];
      for (let j = col; j < 4; j++) M[r][j] -= factor * M[col][j];
    }
  }
  return [M[0][3], M[1][3], M[2][3]];
}

/**
 * Fits an independent Ridge-regularized 2D affine model:
 *   screenX = w0 + w1*fx + w2*fy
 *   screenY = v0 + v1*fx + v2*fy
 * Ridge penalty (lambda) prevents overfitting when samples are noisy.
 */
export function fitRidgeAffine2D(
  features: NormPoint[],
  targets: NormPoint[],
  lambda = 1e-3
): AffineModel {
  const n = Math.min(features.length, targets.length);
  if (n < 3) {
    return { wx: [0.5, 0, 0], wy: [0.5, 0, 0] };
  }

  // Normal matrix X^T X + lambda * I (do not penalize intercept)
  const XtX = [
    [0, 0, 0],
    [0, lambda, 0],
    [0, 0, lambda],
  ];
  const XtTx = [0, 0, 0];
  const XtTy = [0, 0, 0];

  for (let i = 0; i < n; i++) {
    const row = [1, features[i].x, features[i].y];
    for (let r = 0; r < 3; r++) {
      XtTx[r] += row[r] * targets[i].x;
      XtTy[r] += row[r] * targets[i].y;
      for (let c = 0; c < 3; c++) {
        XtX[r][c] += row[r] * row[c];
      }
    }
  }

  return {
    wx: solve3x3(XtX, XtTx),
    wy: solve3x3(XtX, XtTy),
  };
}

export function predictScreenPoint(
  model: AffineModel,
  feature: NormPoint
): NormPoint {
  const x = model.wx[0] + model.wx[1] * feature.x + model.wx[2] * feature.y;
  const y = model.wy[0] + model.wy[1] * feature.x + model.wy[2] * feature.y;
  return {
    x: Math.max(0, Math.min(1, x)),
    y: Math.max(0, Math.min(1, y)),
  };
}

/**
 * Computes RealEye-style pixel accuracy (mean Euclidean error) and precision
 * (standard deviation of Euclidean error).
 */
export function computeAccuracyMetrics(
  actualTargets: NormPoint[],
  predictedPoints: NormPoint[],
  viewport: { width: number; height: number }
): AccuracyMetrics {
  const n = Math.min(actualTargets.length, predictedPoints.length);
  if (n === 0) {
    return {
      meanErrorPx: 0,
      precisionPx: 0,
      within150PxPct: 0,
      samplesCount: 0,
      grade: "Needs Recalibration",
    };
  }

  const errors: number[] = [];
  for (let i = 0; i < n; i++) {
    const dx = (actualTargets[i].x - predictedPoints[i].x) * viewport.width;
    const dy = (actualTargets[i].y - predictedPoints[i].y) * viewport.height;
    errors.push(Math.hypot(dx, dy));
  }

  const mean = errors.reduce((s, e) => s + e, 0) / n;
  const variance =
    errors.reduce((s, e) => s + (e - mean) * (e - mean), 0) / n;
  const stdDev = Math.sqrt(variance);
  const within150 = Math.round(
    (errors.filter((e) => e <= 150).length / n) * 100
  );

  // Benchmark aligned with webcam eye-tracking studies (mobile ~56px, desktop ~106px)
  const grade: AccuracyMetrics["grade"] =
    mean <= 75
      ? "Excellent"
      : mean <= 125
      ? "Good"
      : mean <= 185
      ? "Fair"
      : "Needs Recalibration";

  return {
    meanErrorPx: Math.round(mean),
    precisionPx: Math.round(stdDev),
    within150PxPct: within150,
    samplesCount: n,
    grade,
  };
}

/**
 * Automatically selects the best input mode based on independent per-eye & head-pose error.
 * Protects users with one-eye or bilateral squint from broken binocular averaging!
 */
export function recommendBestInputMode(
  leftEyePx: number,
  rightEyePx: number,
  headPosePx: number
): AdaptiveInputMode {
  // If head-pose clearly beats both eyes, choose squint-proof head tracking
  if (headPosePx < Math.min(leftEyePx, rightEyePx) - 10) {
    return "head_pose";
  }
  // If one eye is significantly more accurate than the other (strabismus/squint), isolate it
  if (leftEyePx + 28 < rightEyePx) return "squint_right"; // right eye drifts -> trust left
  if (rightEyePx + 28 < leftEyePx) return "squint_left"; // left eye drifts -> trust right
  // Both eyes close in quality
  if (Math.min(leftEyePx, rightEyePx) <= 160) return "standard_gaze";
  return "bilateral_squint_independent";
}

export function saveCalibrationBundle(bundle: SavedCalibrationBundle): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(CALIBRATION_STORAGE_KEY, JSON.stringify(bundle));
}

export function loadCalibrationBundle(): SavedCalibrationBundle | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(CALIBRATION_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as SavedCalibrationBundle) : null;
  } catch {
    return null;
  }
}

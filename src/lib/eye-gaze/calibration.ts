import { EYE_GAZE_CONFIG } from "@/lib/eye-gaze/config";
import type {
  EyeGazeAffineMapping,
  EyeGazeProfile,
  EyeGazeVerificationResults,
  GridSize,
} from "@/types/aac";

export interface Point {
  x: number;
  y: number;
}

export interface GazeObservation extends Point {
  quality: number;
  timestamp: number;
  faceCenterX?: number;
  faceCenterY?: number;
  faceWidth?: number;
}

export interface CalibrationObservation {
  input: Point;
  target: Point;
  samples: GazeObservation[];
}

export interface VerificationObservation {
  target: Point;
  samples: GazeObservation[];
}

export interface ViewportSize {
  width: number;
  height: number;
}

export function getCalibrationTargets(): Point[] {
  const fractions = EYE_GAZE_CONFIG.targetFractions;
  return fractions.flatMap((y) =>
    fractions.map((x) => ({ x, y }))
  );
}

export function getVerificationTargets(): Point[] {
  return EYE_GAZE_CONFIG.verificationFractions.map((point) => ({ ...point }));
}

export function median(values: number[]): number {
  if (values.length === 0) throw new Error("Cannot calculate a median from no samples.");
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[middle - 1] + sorted[middle]) / 2
    : sorted[middle];
}

export function summarizeStableSamples(
  samples: GazeObservation[],
  minimumCount: number = EYE_GAZE_CONFIG.samplesPerTarget
): Point | null {
  const valid = samples.filter(
    (sample) =>
      Number.isFinite(sample.x) &&
      Number.isFinite(sample.y) &&
      Number.isFinite(sample.quality) &&
      sample.quality >= EYE_GAZE_CONFIG.minimumSampleQuality
  );
  if (valid.length < minimumCount) return null;

  const medX = median(valid.map((sample) => sample.x));
  const medY = median(valid.map((sample) => sample.y));
  // Trim the furthest 25% outlier frames (blink/glare spikes) before final spread & median.
  const sortedByDist = [...valid].sort(
    (a, b) => Math.hypot(a.x - medX, a.y - medY) - Math.hypot(b.x - medX, b.y - medY)
  );
  const keepCount = Math.max(Math.ceil(valid.length * 0.75), Math.min(valid.length, 6));
  const trimmed = sortedByDist.slice(0, keepCount);
  const x = median(trimmed.map((sample) => sample.x));
  const y = median(trimmed.map((sample) => sample.y));
  const distances = trimmed.map((sample) => Math.hypot(sample.x - x, sample.y - y));
  if (Math.max(...distances) > EYE_GAZE_CONFIG.maximumStableWindowSpread) return null;
  if (valid.every((sample) => sample.faceCenterX !== undefined && sample.faceCenterY !== undefined && sample.faceWidth !== undefined)) {
    const centerX = median(valid.map((sample) => sample.faceCenterX!));
    const centerY = median(valid.map((sample) => sample.faceCenterY!));
    const faceWidth = median(valid.map((sample) => sample.faceWidth!));
    const positionSpread = Math.max(
      ...valid.map((sample) => Math.hypot(sample.faceCenterX! - centerX, sample.faceCenterY! - centerY))
    );
    const widthSpread = Math.max(
      ...valid.map((sample) => Math.abs(sample.faceWidth! - faceWidth) / faceWidth)
    );
    if (
      positionSpread > EYE_GAZE_CONFIG.maximumHeadPositionSpread ||
      widthSpread > EYE_GAZE_CONFIG.maximumHeadCalibrationWidthSpread
    ) return null;
  }
  return { x, y };
}

function solve3x3(matrix: number[][], vector: number[]): [number, number, number] | null {
  const rows = matrix.map((row, index) => [...row, vector[index]]);
  for (let column = 0; column < 3; column += 1) {
    let pivotRow = column;
    for (let row = column + 1; row < 3; row += 1) {
      if (Math.abs(rows[row][column]) > Math.abs(rows[pivotRow][column])) {
        pivotRow = row;
      }
    }
    if (Math.abs(rows[pivotRow][column]) < EYE_GAZE_CONFIG.affinePivotEpsilon) return null;
    [rows[column], rows[pivotRow]] = [rows[pivotRow], rows[column]];

    const pivot = rows[column][column];
    for (let entry = column; entry < 4; entry += 1) rows[column][entry] /= pivot;
    for (let row = 0; row < 3; row += 1) {
      if (row === column) continue;
      const factor = rows[row][column];
      for (let entry = column; entry < 4; entry += 1) {
        rows[row][entry] -= factor * rows[column][entry];
      }
    }
  }
  return [rows[0][3], rows[1][3], rows[2][3]];
}

export function fitAffineMapping(
  observations: CalibrationObservation[]
): EyeGazeAffineMapping {
  if (observations.length !== 9) {
    throw new Error("Calibration requires nine distinct targets.");
  }
  const uniqueTargets = new Set(
    observations.map(({ target }) => `${target.x.toFixed(4)}:${target.y.toFixed(4)}`)
  );
  if (uniqueTargets.size !== observations.length) {
    throw new Error("Calibration targets must be distinct.");
  }

  const inputs = observations.map(({ input }) => input);
  const xSpan = Math.max(...inputs.map((point) => point.x)) - Math.min(...inputs.map((point) => point.x));
  const ySpan = Math.max(...inputs.map((point) => point.y)) - Math.min(...inputs.map((point) => point.y));
  if (
    xSpan < EYE_GAZE_CONFIG.gazeCoverageMinimumSpan ||
    ySpan < EYE_GAZE_CONFIG.gazeCoverageMinimumSpan
  ) {
    throw new Error("Calibration samples do not cover enough gaze positions. Reposition your face and retry.");
  }

  // Center inputs around their mean before solving Ridge-regularized normal equations
  // so small RGB webcam eye spans stay numerically well-conditioned without biasing the intercept.
  const meanX = inputs.reduce((s, p) => s + p.x, 0) / inputs.length;
  const meanY = inputs.reduce((s, p) => s + p.y, 0) / inputs.length;
  const design = observations.map(({ input }) => [input.x - meanX, input.y - meanY, 1]);
  const normal = Array.from({ length: 3 }, (_, row) =>
    Array.from({ length: 3 }, (_, column) =>
      design.reduce((sum, values) => sum + values[row] * values[column], 0)
    )
  );
  // Gentle Ridge damping on centered slopes prevents single-corner RGB webcam blow-ups.
  normal[0][0] += 1e-4;
  normal[1][1] += 1e-4;
  const xCentered = solve3x3(
    normal,
    observations.reduce(
      (sum, { target }, i) => sum.map((value, index) => value + design[i][index] * target.x),
      [0, 0, 0]
    )
  );
  const yCentered = solve3x3(
    normal,
    observations.reduce(
      (sum, { target }, i) => sum.map((value, index) => value + design[i][index] * target.y),
      [0, 0, 0]
    )
  );
  if (!xCentered || !yCentered) {
    throw new Error("Calibration samples form a degenerate mapping. Repeat calibration.");
  }
  const xCoefficients: [number, number, number] = [
    xCentered[0],
    xCentered[1],
    xCentered[2] - xCentered[0] * meanX - xCentered[1] * meanY,
  ];
  const yCoefficients: [number, number, number] = [
    yCentered[0],
    yCentered[1],
    yCentered[2] - yCentered[0] * meanX - yCentered[1] * meanY,
  ];

  const mapping: EyeGazeAffineMapping = { x: xCoefficients, y: yCoefficients };
  for (const { input } of observations) {
    const mapped = mapGazeToScreen(mapping, input);
    if (
      !Number.isFinite(mapped.x) ||
      !Number.isFinite(mapped.y) ||
      mapped.x < EYE_GAZE_CONFIG.plausibleMappedCoordinateMinimum ||
      mapped.x > EYE_GAZE_CONFIG.plausibleMappedCoordinateMaximum ||
      mapped.y < EYE_GAZE_CONFIG.plausibleMappedCoordinateMinimum ||
      mapped.y > EYE_GAZE_CONFIG.plausibleMappedCoordinateMaximum
    ) {
      throw new Error("Calibration produced implausible screen coordinates. Repeat calibration.");
    }
  }
  return mapping;
}

export function mapGazeToScreen(mapping: EyeGazeAffineMapping, gaze: Point): Point {
  return {
    x: mapping.x[0] * gaze.x + mapping.x[1] * gaze.y + mapping.x[2],
    y: mapping.y[0] * gaze.x + mapping.y[1] * gaze.y + mapping.y[2],
  };
}

function isPlausibleMapping(mapping: EyeGazeAffineMapping | undefined): boolean {
  return (
    !!mapping &&
    [mapping.x, mapping.y].every(
      (coefficients) =>
        Array.isArray(coefficients) &&
        coefficients.length === 3 &&
        coefficients.every(Number.isFinite)
    )
  );
}

export function calculateVerification(
  mapping: EyeGazeAffineMapping,
  observations: VerificationObservation[],
  viewport: ViewportSize,
  gridSize: GridSize
): EyeGazeVerificationResults {
  if (observations.length !== EYE_GAZE_CONFIG.verificationFractions.length) {
    throw new Error("All four independent verification targets are required.");
  }
  const cellSize = Math.min(viewport.width / gridSize, viewport.height / gridSize);
  const meanErrorThresholdPx = cellSize * EYE_GAZE_CONFIG.meanErrorCellRatio;
  const maxErrorThresholdPx = cellSize * EYE_GAZE_CONFIG.maximumErrorCellRatio;
  const targetErrorsPx = observations.map(({ target, samples }) => {
    const gaze = summarizeStableSamples(samples);
    if (!gaze) throw new Error("Verification samples were incomplete or unstable.");
    const predicted = mapGazeToScreen(mapping, gaze);
    return Math.hypot(
      (predicted.x - target.x) * viewport.width,
      (predicted.y - target.y) * viewport.height
    );
  });
  const meanErrorPx = targetErrorsPx.reduce((sum, error) => sum + error, 0) / targetErrorsPx.length;
  const maxErrorPx = Math.max(...targetErrorsPx);

  return {
    meanErrorPx,
    maxErrorPx,
    meanErrorThresholdPx,
    maxErrorThresholdPx,
    targetErrorsPx,
    passed: meanErrorPx <= meanErrorThresholdPx && maxErrorPx <= maxErrorThresholdPx,
  };
}

export function isWellFormedEyeGazeProfile(value: unknown): value is EyeGazeProfile {
  if (!value || typeof value !== "object") return false;
  const profile = value as Partial<EyeGazeProfile>;
  const mapping = profile.mapping;
  const verification = profile.verification;
  const sampleMetadata = profile.sampleMetadata;
  return (
    typeof profile.id === "string" &&
    profile.id.length > 0 &&
    profile.valid === true &&
    isPlausibleMapping(mapping) &&
    !!profile.viewport &&
    Number.isFinite(profile.viewport.width) &&
    profile.viewport.width > 0 &&
    Number.isFinite(profile.viewport.height) &&
    profile.viewport.height > 0 &&
    [2, 3, 4, 5, 6].includes(profile.gridSize as number) &&
    !!verification &&
    verification.passed === true &&
    Number.isFinite(verification.meanErrorPx) &&
    verification.meanErrorPx >= 0 &&
    Number.isFinite(verification.maxErrorPx) &&
    verification.maxErrorPx >= 0 &&
    Number.isFinite(verification.meanErrorThresholdPx) &&
    verification.meanErrorThresholdPx > 0 &&
    Number.isFinite(verification.maxErrorThresholdPx) &&
    verification.maxErrorThresholdPx > 0 &&
    verification.meanErrorPx <= verification.meanErrorThresholdPx &&
    verification.maxErrorPx <= verification.maxErrorThresholdPx &&
    Array.isArray(verification.targetErrorsPx) &&
    verification.targetErrorsPx.length === 4 &&
    verification.targetErrorsPx.every((error) => Number.isFinite(error) && error >= 0) &&
    (profile.cameraDeviceId === null || typeof profile.cameraDeviceId === "string") &&
    !!sampleMetadata &&
    sampleMetadata.calibrationTargetCount === 9 &&
    sampleMetadata.verificationTargetCount === 4 &&
    Array.isArray(sampleMetadata.samplesPerCalibrationTarget) &&
    sampleMetadata.samplesPerCalibrationTarget.length === 9 &&
    sampleMetadata.samplesPerCalibrationTarget.every(
      (count) => Number.isInteger(count) && count >= EYE_GAZE_CONFIG.samplesPerTarget
    ) &&
    Array.isArray(sampleMetadata.samplesPerVerificationTarget) &&
    sampleMetadata.samplesPerVerificationTarget.length === 4 &&
    sampleMetadata.samplesPerVerificationTarget.every(
      (count) => Number.isInteger(count) && count >= EYE_GAZE_CONFIG.samplesPerTarget
    ) &&
    typeof profile.completedAt === "string" &&
    Number.isFinite(Date.parse(profile.completedAt))
  );
}

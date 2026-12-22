import type { CalibrationProfile, CalibrationSample } from "@/types";

function solveLinear3(matrix: number[][], vector: number[]) {
  const a = matrix.map((row, index) => [...row, vector[index]]);
  for (let col = 0; col < 3; col++) {
    let pivot = col;
    for (let row = col + 1; row < 3; row++) {
      if (Math.abs(a[row][col]) > Math.abs(a[pivot][col])) pivot = row;
    }
    if (Math.abs(a[pivot][col]) < 1e-8) return null;
    [a[col], a[pivot]] = [a[pivot], a[col]];
    const divisor = a[col][col];
    for (let value = 0; value < 4; value++) a[col][value] /= divisor;
    for (let row = 0; row < 3; row++) {
      if (row === col) continue;
      const factor = a[row][col];
      for (let value = 0; value < 4; value++) a[row][value] -= factor * a[col][value];
    }
  }
  return [a[0][3], a[1][3], a[2][3]];
}

export function buildAffineMap(samples: CalibrationSample[]) {
  if (samples.length < 9) return null;
  const matrix = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ];
  const targetX = [0, 0, 0];
  const targetY = [0, 0, 0];

  for (const sample of samples) {
    const row = [1, sample.gazeX, sample.gazeY];
    for (let i = 0; i < 3; i++) {
      targetX[i] += row[i] * sample.targetX;
      targetY[i] += row[i] * sample.targetY;
      for (let j = 0; j < 3; j++) matrix[i][j] += row[i] * row[j];
    }
  }

  const x = solveLinear3(matrix, targetX);
  const y = solveLinear3(matrix, targetY);
  return x && y ? { x: x as [number, number, number], y: y as [number, number, number] } : null;
}

export function mapGazeToViewport(profile: CalibrationProfile | null, normalizedX: number, normalizedY: number) {
  if (!profile?.affine) return null;
  const xValue = profile.affine.x[0] + profile.affine.x[1] * normalizedX + profile.affine.x[2] * normalizedY;
  const yValue = profile.affine.y[0] + profile.affine.y[1] * normalizedX + profile.affine.y[2] * normalizedY;
  return { x: xValue * window.innerWidth, y: yValue * window.innerHeight };
}

export function validateCalibrationSamples(samples: CalibrationSample[]) {
  if (samples.length < 9) return { valid: false, score: 0, reason: "Collect all nine calibration targets." };

  const uniqueTargets = new Set(samples.map((sample) => `${Math.round(sample.targetX * 100)}:${Math.round(sample.targetY * 100)}`));
  if (uniqueTargets.size < 9) return { valid: false, score: 0, reason: "Visit each of the nine calibration targets." };

  const confidence = samples.reduce((sum, sample) => sum + sample.confidence, 0) / samples.length;
  const mappedX = samples.map((sample) => sample.gazeX);
  const mappedY = samples.map((sample) => sample.gazeY);
  const spreadX = Math.max(...mappedX) - Math.min(...mappedX);
  const spreadY = Math.max(...mappedY) - Math.min(...mappedY);
  if (spreadX < 0.15 || spreadY < 0.15) {
    return { valid: false, score: confidence, reason: "Gaze observations did not cover the screen consistently." };
  }
  if (confidence < 0.55) {
    return { valid: false, score: confidence, reason: "Tracking confidence is too low. Improve lighting and face position." };
  }

  const affine = buildAffineMap(samples);
  if (!affine) return { valid: false, score: confidence, reason: "The gaze mapping is unstable. Recalibrate." };
  return { valid: true, score: confidence, reason: null };
}

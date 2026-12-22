"use client";

import { FaceLandmarker, FilesetResolver } from "@mediapipe/tasks-vision";

export interface FaceTrackingFrame {
  gaze: { x: number; y: number; confidence: number; normalizedX: number; normalizedY: number };
  irisVisible: boolean;
  faceVisible: boolean;
  headPose: { yaw: number; pitch: number; roll: number };
  timestamp: number;
}

let faceLandmarker: FaceLandmarker | null = null;

export async function createFaceTracker() {
  if (faceLandmarker) return faceLandmarker;

  const vision = await FilesetResolver.forVisionTasks(
    "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm"
  );

  try {
    faceLandmarker = await FaceLandmarker.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath:
          "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
        delegate: "GPU",
      },
      runningMode: "VIDEO",
      numFaces: 1,
      outputFacialTransformationMatrixes: true,
      outputFaceBlendshapes: false,
    });
  } catch {
    faceLandmarker = await FaceLandmarker.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath:
          "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
        delegate: "CPU",
      },
      runningMode: "VIDEO",
      numFaces: 1,
      outputFacialTransformationMatrixes: true,
      outputFaceBlendshapes: false,
    });
  }

  return faceLandmarker;
}

export function closeFaceTracker() {
  faceLandmarker?.close();
  faceLandmarker = null;
}

export function processFaceTrackingResult(
  video: HTMLVideoElement,
  result: ReturnType<FaceLandmarker["detectForVideo"]>
): FaceTrackingFrame | null {
  const landmarks = result.faceLandmarks?.[0];
  if (!landmarks || landmarks.length < 478) return null;

  const leftIris = landmarks.slice(468, 473);
  const rightIris = landmarks.slice(473, 478);
  const leftValid = leftIris.every((point) => point.visibility !== 0);
  const rightValid = rightIris.every((point) => point.visibility !== 0);
  if (!leftValid && !rightValid) return null;

  const irisPoints = [...(leftValid ? leftIris : []), ...(rightValid ? rightIris : [])];
  const avg = irisPoints.reduce(
    (sum, point) => ({ x: sum.x + point.x / irisPoints.length, y: sum.y + point.y / irisPoints.length }),
    { x: 0, y: 0 }
  );

  const matrix = result.facialTransformationMatrixes?.[0]?.data;
  let yaw = 0;
  let pitch = 0;
  let roll = 0;
  if (matrix && matrix.length >= 16) {
    yaw = Math.atan2(matrix[8], matrix[0]) * (180 / Math.PI);
    pitch = Math.asin(-matrix[9]) * (180 / Math.PI);
    roll = Math.atan2(matrix[1], matrix[5]) * (180 / Math.PI);
  }

  return {
    faceVisible: true,
    irisVisible: leftValid || rightValid,
    gaze: {
      x: Math.max(0, Math.min(1, avg.x)) * video.clientWidth,
      y: Math.max(0, Math.min(1, avg.y)) * video.clientHeight,
      confidence: irisPoints.length >= 8 ? 0.82 : 0.55,
      normalizedX: Math.max(0, Math.min(1, avg.x)),
      normalizedY: Math.max(0, Math.min(1, avg.y)),
    },
    headPose: { yaw, pitch, roll },
    timestamp: performance.now(),
  };
}

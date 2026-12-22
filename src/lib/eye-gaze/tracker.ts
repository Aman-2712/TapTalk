import type {
  FaceLandmarker,
  FaceLandmarkerResult,
  NormalizedLandmark,
} from "@mediapipe/tasks-vision";
import { EYE_GAZE_CONFIG } from "@/lib/eye-gaze/config";
import { OneEuroFilter } from "@/lib/oneEuroFilter";

export interface EyeGazeSample {
  x: number;
  y: number;
  quality: number;
  eyesOpen: boolean;
  timestamp: number;
  faceCenterX: number;
  faceCenterY: number;
  faceWidth: number;
  headMovement: boolean;
}

export type TrackingMessage =
  | "No face detected"
  | "Center your face in the camera"
  | "Move closer to the camera"
  | "Move farther from the camera"
  | "Keep both eyes visible"
  | "Keep both eyes open"
  | "Open your eyes a little wider"
  | "Look toward the camera"
  | "Hold your head still"
  | "Tracking eyes";

export interface TrackerFrame {
  sample: EyeGazeSample | null;
  message: TrackingMessage;
}

export interface EyeGazeTracker {
  detect(video: HTMLVideoElement, timestamp: number): TrackerFrame;
  close(): void;
}

// MediaPipe Tasks Vision 1.5.0 eye contours and iris connections use these 478-point indices.
const EYE_TOPOLOGY = {
  left: {
    corners: [362, 263],
    lids: [386, 374],
    iris: [473, 474, 475, 476, 477],
    blinkBlendshape: "eyeBlinkLeft",
  },
  right: {
    corners: [33, 133],
    lids: [159, 145],
    iris: [468, 469, 470, 471, 472],
    blinkBlendshape: "eyeBlinkRight",
  },
} as const;

function averageLandmarks(
  landmarks: NormalizedLandmark[],
  indices: readonly number[]
): { x: number; y: number } {
  return indices.reduce(
    (sum, index) => ({
      x: sum.x + landmarks[index].x / indices.length,
      y: sum.y + landmarks[index].y / indices.length,
    }),
    { x: 0, y: 0 }
  );
}

function getBlendshapeScore(result: FaceLandmarkerResult, name: string): number {
  return result.faceBlendshapes[0]?.categories.find((category) => category.categoryName === name)?.score ?? 0;
}

function faceBounds(landmarks: NormalizedLandmark[]) {
  const xs = landmarks.map((landmark) => landmark.x);
  const ys = landmarks.map((landmark) => landmark.y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  return {
    minX,
    maxX,
    minY,
    maxY,
    width: maxX - minX,
    centerX: (minX + maxX) / 2,
    centerY: (minY + maxY) / 2,
  };
}

function getEyeMeasurement(
  landmarks: NormalizedLandmark[],
  topology: (typeof EYE_TOPOLOGY)[keyof typeof EYE_TOPOLOGY]
) {
  // Normalize each iris center inside its eye-corner and eyelid rectangle.
  const firstCorner = landmarks[topology.corners[0]];
  const secondCorner = landmarks[topology.corners[1]];
  const cornerMinX = Math.min(firstCorner.x, secondCorner.x);
  const cornerMaxX = Math.max(firstCorner.x, secondCorner.x);
  const eyeWidth = cornerMaxX - cornerMinX;
  const upperLid = landmarks[topology.lids[0]];
  const lowerLid = landmarks[topology.lids[1]];
  const eyeHeight = Math.abs(lowerLid.y - upperLid.y);
  const iris = averageLandmarks(landmarks, topology.iris);
  const top = Math.min(upperLid.y, lowerLid.y);
  const bottom = Math.max(upperLid.y, lowerLid.y);

  if (
    eyeWidth < EYE_GAZE_CONFIG.minimumEyeWidth ||
    bottom - top < EYE_GAZE_CONFIG.minimumEyeHeight
  ) return null;
  const midY = (firstCorner.y + secondCorner.y) / 2;
  return {
    x: (iris.x - cornerMinX) / eyeWidth,
    y: (iris.y - midY) / eyeWidth,
    openRatio: eyeHeight / eyeWidth,
  };
}

export function estimateEyeGaze(
  result: FaceLandmarkerResult,
  timestamp: number,
  previousFace?: { x: number; y: number; width: number }
): TrackerFrame {
  const landmarks = result.faceLandmarks[0];
  if (!landmarks || landmarks.length < EYE_GAZE_CONFIG.minimumFaceLandmarks) {
    return { sample: null, message: "No face detected" };
  }

  const bounds = faceBounds(landmarks);
  if (
    bounds.centerX < EYE_GAZE_CONFIG.faceCenterXMin ||
    bounds.centerX > EYE_GAZE_CONFIG.faceCenterXMax ||
    bounds.centerY < EYE_GAZE_CONFIG.faceCenterYMin ||
    bounds.centerY > EYE_GAZE_CONFIG.faceCenterYMax
  ) {
    return { sample: null, message: "Center your face in the camera" };
  }
  if (bounds.width < EYE_GAZE_CONFIG.minimumFaceWidth) {
    return { sample: null, message: "Move closer to the camera" };
  }
  if (bounds.width > EYE_GAZE_CONFIG.maximumFaceWidth) {
    return { sample: null, message: "Move farther from the camera" };
  }

  const left = getEyeMeasurement(landmarks, EYE_TOPOLOGY.left);
  const right = getEyeMeasurement(landmarks, EYE_TOPOLOGY.right);
  if (!left || !right) return { sample: null, message: "Keep both eyes visible" };

  const closed =
    left.openRatio < EYE_GAZE_CONFIG.minimumEyeOpenRatio ||
    right.openRatio < EYE_GAZE_CONFIG.minimumEyeOpenRatio ||
    getBlendshapeScore(result, EYE_TOPOLOGY.left.blinkBlendshape) >
      EYE_GAZE_CONFIG.maximumBlinkBlendshape ||
    getBlendshapeScore(result, EYE_TOPOLOGY.right.blinkBlendshape) >
      EYE_GAZE_CONFIG.maximumBlinkBlendshape;
  if (closed) return { sample: null, message: "Keep both eyes open" };

  const headMovement = previousFace
    ? Math.hypot(bounds.centerX - previousFace.x, bounds.centerY - previousFace.y) >
        EYE_GAZE_CONFIG.maximumHeadMovementPerFrame ||
      Math.abs(bounds.width - previousFace.width) >
        previousFace.width * EYE_GAZE_CONFIG.maximumHeadWidthChangeRatio
    : false;
  const faceCenterQuality = Math.max(
    0,
    1 -
      Math.hypot(
        bounds.centerX - EYE_GAZE_CONFIG.faceCenterX,
        bounds.centerY - EYE_GAZE_CONFIG.faceCenterY
      ) /
        EYE_GAZE_CONFIG.faceCenterQualityRange
  );
  const faceSizeQuality = Math.max(
    0,
    1 -
      Math.abs(bounds.width - EYE_GAZE_CONFIG.faceWidthQualityTarget) /
        EYE_GAZE_CONFIG.faceSizeQualityRange
  );
  const eyeOpenQuality = Math.min(
    1,
    (left.openRatio + right.openRatio) / 2 / EYE_GAZE_CONFIG.qualityEyeOpenRatioTarget
  );
  const eyeAgreementQuality = Math.max(
    0,
    1 - Math.abs(left.x - right.x) / EYE_GAZE_CONFIG.eyeAgreementQualityRange
  );
  const quality = headMovement
    ? 0
    : Math.min(faceCenterQuality, faceSizeQuality, eyeOpenQuality, eyeAgreementQuality);
  const message: TrackingMessage = headMovement
    ? "Hold your head still"
    : faceCenterQuality < EYE_GAZE_CONFIG.minimumSampleQuality
      ? "Center your face in the camera"
      : faceSizeQuality < EYE_GAZE_CONFIG.minimumSampleQuality
        ? bounds.width > EYE_GAZE_CONFIG.faceWidthQualityTarget
          ? "Move farther from the camera"
          : "Move closer to the camera"
        : eyeOpenQuality < EYE_GAZE_CONFIG.minimumSampleQuality
          ? "Open your eyes a little wider"
          : eyeAgreementQuality < EYE_GAZE_CONFIG.minimumSampleQuality
            ? "Look toward the camera"
            : "Tracking eyes";
  const sample: EyeGazeSample = {
    x: (left.x + right.x) / 2,
    y: (left.y + right.y) / 2,
    quality,
    eyesOpen: true,
    timestamp,
    faceCenterX: bounds.centerX,
    faceCenterY: bounds.centerY,
    faceWidth: bounds.width,
    headMovement,
  };
  return {
    sample,
    message,
  };
}

export async function createEyeGazeTracker(): Promise<EyeGazeTracker> {
  const vision = await import("@mediapipe/tasks-vision");
  const fileset = await vision.FilesetResolver.forVisionTasks("/mediapipe/wasm");
  // Landmark coordinates stay in camera space; calibration and live share that orientation.
  const commonOptions = {
    baseOptions: {
      modelAssetPath: "/mediapipe/face_landmarker.task",
    },
    runningMode: "VIDEO" as const,
    numFaces: 1,
    outputFaceBlendshapes: true,
    minFaceDetectionConfidence: EYE_GAZE_CONFIG.faceDetectionConfidence,
    minFacePresenceConfidence: EYE_GAZE_CONFIG.facePresenceConfidence,
    minTrackingConfidence: EYE_GAZE_CONFIG.faceTrackingConfidence,
  };

  let landmarker: FaceLandmarker;
  try {
    landmarker = await vision.FaceLandmarker.createFromOptions(fileset, {
      ...commonOptions,
      baseOptions: { ...commonOptions.baseOptions, delegate: "GPU" },
    });
  } catch {
    landmarker = await vision.FaceLandmarker.createFromOptions(fileset, {
      ...commonOptions,
      baseOptions: { ...commonOptions.baseOptions, delegate: "CPU" },
    });
  }

  let previousFace: { x: number; y: number; width: number } | undefined;
  let closed = false;
  const xFilter = new OneEuroFilter(1.2, 0.03, 1.0);
  const yFilter = new OneEuroFilter(1.2, 0.03, 1.0);
  return {
    detect(video, timestamp) {
      if (closed || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) {
        return { sample: null, message: "No face detected" };
      }
      const result = landmarker.detectForVideo(video, timestamp);
      const frame = estimateEyeGaze(result, timestamp, previousFace);
      if (frame.sample) {
        frame.sample.x = xFilter.filter(frame.sample.x, timestamp);
        frame.sample.y = yFilter.filter(frame.sample.y, timestamp);
        previousFace = {
          x: frame.sample.faceCenterX,
          y: frame.sample.faceCenterY,
          width: frame.sample.faceWidth,
        };
      } else {
        previousFace = undefined;
        xFilter.reset();
        yFilter.reset();
      }
      return frame;
    },
    close() {
      if (closed) return;
      closed = true;
      landmarker.close();
    },
  };
}

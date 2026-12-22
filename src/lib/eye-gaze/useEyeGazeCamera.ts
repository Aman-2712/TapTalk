"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { EYE_GAZE_CONFIG } from "@/lib/eye-gaze/config";
import {
  createEyeGazeTracker,
  type EyeGazeTracker,
  type EyeGazeSample,
  type TrackingMessage,
} from "@/lib/eye-gaze/tracker";

export type CameraStatus =
  | "idle"
  | "requesting"
  | "initializing"
  | "ready"
  | "paused"
  | "error"
  | "disconnected";

export interface CameraDevice {
  deviceId: string;
  label: string;
}

interface CameraState {
  status: CameraStatus;
  error: string | null;
  devices: CameraDevice[];
  deviceId: string | null;
  trackingMessage: TrackingMessage | "Camera not started" | "Tracking paused";
  sample: EyeGazeSample | null;
}

function getCameraError(error: unknown): string {
  if (!(error instanceof DOMException)) {
    return error instanceof Error ? error.message : "The camera could not be started.";
  }
  switch (error.name) {
    case "NotAllowedError":
    case "SecurityError":
      return "Camera permission was denied. Allow camera access in your browser settings, then try again.";
    case "NotFoundError":
    case "DevicesNotFoundError":
      return "No camera was found. Connect a camera or use touch or scanning instead.";
    case "NotReadableError":
    case "TrackStartError":
      return "The camera is unavailable or being used by another app. Close other camera apps and retry.";
    case "OverconstrainedError":
      return "That camera is unavailable. Select another camera or retry.";
    default:
      return "The camera could not be started. Check browser support and camera permissions.";
  }
}

export function useEyeGazeCamera(videoRef: React.RefObject<HTMLVideoElement | null>) {
  const [state, setState] = useState<CameraState>({
    status: "idle",
    error: null,
    devices: [],
    deviceId: null,
    trackingMessage: "Camera not started",
    sample: null,
  });
  const generationRef = useRef(0);
  const streamRef = useRef<MediaStream | null>(null);
  const trackerRef = useRef<Awaited<ReturnType<typeof createEyeGazeTracker>> | null>(null);
  const frameRef = useRef<number | null>(null);
  const pendingCameraRequestRef = useRef<Promise<MediaStream> | null>(null);
  const pendingTrackerRequestRef = useRef<Promise<EyeGazeTracker> | null>(null);
  const permissionRef = useRef<PermissionStatus | null>(null);
  const permissionHandlerRef = useRef<(() => void) | null>(null);
  const pausedRef = useRef(false);
  const statusRef = useRef<CameraStatus>("idle");

  const setStatus = useCallback((status: CameraStatus) => {
    statusRef.current = status;
    setState((current) => ({ ...current, status }));
  }, []);

  const stop = useCallback(() => {
    generationRef.current += 1;
    statusRef.current = "idle";
    if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
    frameRef.current = null;
    trackerRef.current?.close();
    trackerRef.current = null;
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.onended = null;
        track.stop();
      }
    }
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    pausedRef.current = false;
    if (permissionHandlerRef.current) {
      permissionRef.current?.removeEventListener("change", permissionHandlerRef.current);
    }
    permissionRef.current = null;
    setState((current) => ({
      ...current,
      status: "idle",
      error: null,
      sample: null,
      trackingMessage: "Camera not started",
    }));
  }, [videoRef]);

  const handlePermissionChange = useCallback(() => {
    if (permissionRef.current?.state === "denied") {
      stop();
      setState((current) => ({
        ...current,
        status: "error",
        error: "Camera permission was revoked. Allow access in browser settings and retry.",
      }));
    }
  }, [stop]);
  permissionHandlerRef.current = handlePermissionChange;

  const start = useCallback(
    async (requestedDeviceId?: string | null) => {
      if (statusRef.current === "requesting" || statusRef.current === "initializing" || statusRef.current === "ready") {
        return;
      }
      const generation = ++generationRef.current;
      const video = videoRef.current;
      if (!video) return;
      if (!navigator.mediaDevices?.getUserMedia) {
        setState((current) => ({
          ...current,
          status: "error",
          error: "This browser does not support camera access. Use touch or scanning instead.",
        }));
        return;
      }

      setState((current) => ({
        ...current,
        status: "requesting",
        error: null,
        sample: null,
        trackingMessage: "Camera not started",
      }));
      statusRef.current = "requesting";

      let stream: MediaStream | null = null;
      try {
        const previousRequest = pendingCameraRequestRef.current;
        if (previousRequest) {
          try {
            const previousStream = await previousRequest;
            previousStream.getTracks().forEach((track) => track.stop());
          } catch {
            // A cancelled or denied earlier request has no stream to release.
          }
          if (generation !== generationRef.current) return;
        }
        const enumerated = await navigator.mediaDevices.enumerateDevices();
        if (generation !== generationRef.current) return;
        setState((current) => ({
          ...current,
          devices: enumerated
            .filter((device) => device.kind === "videoinput")
            .map((device, index) => ({
              deviceId: device.deviceId,
              label: device.label || `Camera ${index + 1}`,
            })),
        }));
        const videoConstraints: MediaTrackConstraints = {
          width: { ideal: EYE_GAZE_CONFIG.cameraWidthIdeal },
          height: { ideal: EYE_GAZE_CONFIG.cameraHeightIdeal },
          ...(requestedDeviceId ? { deviceId: { exact: requestedDeviceId } } : { facingMode: "user" }),
        };
        const cameraRequest = navigator.mediaDevices.getUserMedia({
          audio: false,
          video: videoConstraints,
        });
        pendingCameraRequestRef.current = cameraRequest;
        try {
          stream = await cameraRequest;
        } finally {
          if (pendingCameraRequestRef.current === cameraRequest) {
            pendingCameraRequestRef.current = null;
          }
        }
        if (generation !== generationRef.current) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        streamRef.current = stream;
        video.srcObject = stream;
        await video.play();
        if (generation !== generationRef.current) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        setStatus("initializing");

        const previousTrackerRequest = pendingTrackerRequestRef.current;
        if (previousTrackerRequest) {
          try {
            (await previousTrackerRequest).close();
          } catch {
            // A cancelled or failed tracker initialization has no task to release.
          }
          if (generation !== generationRef.current) {
            stream.getTracks().forEach((track) => track.stop());
            return;
          }
        }
        const trackerRequest = createEyeGazeTracker();
        pendingTrackerRequestRef.current = trackerRequest;
        let tracker: EyeGazeTracker;
        try {
          tracker = await trackerRequest;
        } finally {
          if (pendingTrackerRequestRef.current === trackerRequest) {
            pendingTrackerRequestRef.current = null;
          }
        }
        if (generation !== generationRef.current) {
          tracker.close();
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        trackerRef.current = tracker;
        const activeTrack = stream.getVideoTracks()[0];
        const deviceId = activeTrack?.getSettings().deviceId ?? requestedDeviceId ?? null;
        const devices = (await navigator.mediaDevices.enumerateDevices())
          .filter((device) => device.kind === "videoinput")
          .map((device, index) => ({
            deviceId: device.deviceId,
            label: device.label || `Camera ${index + 1}`,
          }));
        if (generation !== generationRef.current) return;
        setState((current) => ({
          ...current,
          status: "ready",
          error: null,
          devices,
          deviceId,
          trackingMessage: "No face detected",
        }));
        statusRef.current = "ready";

        activeTrack?.addEventListener(
          "ended",
          () => {
            if (generation !== generationRef.current) return;
            stop();
            setState((current) => ({
              ...current,
              status: "disconnected",
              error: "The camera disconnected. Reconnect it or use touch or scanning.",
            }));
          },
          { once: true }
        );

        try {
          const permission = await navigator.permissions?.query({ name: "camera" as PermissionName });
          if (generation === generationRef.current && permission) {
            permissionRef.current = permission;
            permission.addEventListener("change", handlePermissionChange);
          }
        } catch {
          // Permission query is not supported by every browser; track errors still recover safely.
        }

        let lastDetectionAt = 0;
        let lastVideoTime = -1;
        let latestSampleAt = 0;
        let staleWasPublished = false;
        const detectFrame = (now: number) => {
          if (generation !== generationRef.current || !trackerRef.current || !streamRef.current) return;
          if (!pausedRef.current && video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
            if (
              video.currentTime !== lastVideoTime &&
              now - lastDetectionAt >= 1000 / 30
            ) {
              lastVideoTime = video.currentTime;
              lastDetectionAt = now;
              try {
                const frame = trackerRef.current.detect(video, now);
                latestSampleAt = frame.sample ? now : 0;
                staleWasPublished = false;
                setState((current) => ({
                  ...current,
                  sample: frame.sample,
                  trackingMessage: frame.message,
                }));
              } catch (error) {
                stop();
                setState((current) => ({
                  ...current,
                  status: "error",
                  error: error instanceof Error ? error.message : "Eye tracking stopped unexpectedly.",
                }));
                return;
              }
            }
            if (
              latestSampleAt > 0 &&
              now - latestSampleAt > EYE_GAZE_CONFIG.staleSampleAfterMs &&
              !staleWasPublished
            ) {
              staleWasPublished = true;
              setState((current) => ({
                ...current,
                sample: null,
                trackingMessage: "No face detected",
              }));
            }
          }
          frameRef.current = requestAnimationFrame(detectFrame);
        };
        frameRef.current = requestAnimationFrame(detectFrame);
      } catch (error) {
        stream?.getTracks().forEach((track) => track.stop());
        if (generation !== generationRef.current) return;
        if (video.srcObject === stream) video.srcObject = null;
        trackerRef.current?.close();
        trackerRef.current = null;
        streamRef.current = null;
        setState((current) => ({
          ...current,
          status: "error",
          error: getCameraError(error),
          sample: null,
        }));
        statusRef.current = "error";
      }
    },
    [handlePermissionChange, setStatus, stop, videoRef]
  );

  const selectDevice = useCallback(
    (deviceId: string) => {
      stop();
      void start(deviceId);
    },
    [start, stop]
  );

  const pause = useCallback(() => {
    pausedRef.current = true;
    setState((current) => ({
      ...current,
      status: "paused",
      sample: null,
      trackingMessage: "Tracking paused",
    }));
    statusRef.current = "paused";
  }, []);

  const resume = useCallback(() => {
    if (!streamRef.current || !trackerRef.current) return;
    pausedRef.current = false;
    setStatus("ready");
  }, [setStatus]);

  useEffect(() => {
    const handleDeviceChange = () => {
      void navigator.mediaDevices?.enumerateDevices().then((devices) => {
        setState((current) => ({
          ...current,
          devices: devices
            .filter((device) => device.kind === "videoinput")
            .map((device, index) => ({
              deviceId: device.deviceId,
              label: device.label || `Camera ${index + 1}`,
            })),
        }));
      });
    };
    navigator.mediaDevices?.addEventListener("devicechange", handleDeviceChange);
    return () => navigator.mediaDevices?.removeEventListener("devicechange", handleDeviceChange);
  }, []);

  useEffect(() => () => stop(), [stop]);

  return {
    ...state,
    start,
    stop,
    pause,
    resume,
    selectDevice,
    stale: !state.sample || performance.now() - state.sample.timestamp > EYE_GAZE_CONFIG.staleSampleAfterMs,
  };
}

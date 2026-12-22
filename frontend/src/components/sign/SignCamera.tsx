"use client";

import { useRef, useState, useCallback, useEffect } from "react";
import { Camera, CameraOff, Loader2 } from "lucide-react";
import { useSignStore, usePreferences } from "@/lib/store";
import { submitRecognition, submitTranslation, createSession } from "@/lib/api-client";
import type { SupportedLanguage } from "@/types";

const FRAME_CAPTURE_INTERVAL_MS = 100;
const MIN_FRAMES = 15;
const MAX_FRAMES = 60;

export function SignCamera() {
  const videoRef  = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const framesRef = useRef<string[]>([]);

  const [cameraActive, setCameraActive] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const { preferred_language } = usePreferences();
  const {
    sessionId, setSession, setRecognition, setTranslation,
    setRecognizing, setTranslating, setBackendStatus, reset,
  } = useSignStore();

  const startCamera = useCallback(async () => {
    setCameraError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: 320, height: 240 },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setCameraActive(true);
    } catch (err) {
      setCameraError("Camera access denied. Please allow camera access.");
    }
  }, []);

  const stopCamera = useCallback(() => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
    setCapturing(false);
    framesRef.current = [];
  }, []);

  const captureFrame = useCallback((): string | null => {
    const video  = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return null;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    canvas.width  = video.videoWidth  || 320;
    canvas.height = video.videoHeight || 240;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.7).replace("data:image/jpeg;base64,", "");
  }, []);

  const startCapture = useCallback(async () => {
    if (!cameraActive) return;
    framesRef.current = [];
    setCapturing(true);
    reset();

    // Ensure we have a session
    let currentSessionId = sessionId;
    if (!currentSessionId) {
      try {
        const sess = await createSession({ target_language: preferred_language as SupportedLanguage });
        currentSessionId = sess.id;
        setSession(sess.id);
        setBackendStatus("connected");
      } catch {
        setBackendStatus("error");
        setCapturing(false);
        return;
      }
    }

    intervalRef.current = setInterval(() => {
      const frame = captureFrame();
      if (frame) framesRef.current.push(frame);

      if (framesRef.current.length >= MAX_FRAMES) {
        stopCapture(currentSessionId!);
      }
    }, FRAME_CAPTURE_INTERVAL_MS);
  }, [cameraActive, sessionId, preferred_language, captureFrame]);

  const stopCapture = useCallback(async (sid: string) => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    setCapturing(false);

    const frames = framesRef.current;
    framesRef.current = [];

    if (frames.length < MIN_FRAMES) return;

    setRecognizing(true);
    try {
      const recResult = await submitRecognition({
        session_id: sid,
        frames_b64: frames,
        target_sign_language: "ISL",
      });
      setRecognition(recResult);

      if (recResult.status === "SUCCESS") {
        setTranslating(true);
        const transResult = await submitTranslation({
          session_id: sid,
          recognition_id: recResult.recognition_id,
          target_language: preferred_language as SupportedLanguage,
        });
        setTranslation(transResult);
      }
    } catch {
      setBackendStatus("error");
    } finally {
      setRecognizing(false);
      setTranslating(false);
    }
  }, [preferred_language, setRecognition, setTranslation, setRecognizing, setTranslating, setBackendStatus]);

  useEffect(() => {
    return () => { stopCamera(); };
  }, [stopCamera]);

  return (
    <div className="rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 overflow-hidden">
      <div className="relative bg-black aspect-video flex items-center justify-center">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className={`w-full h-full object-cover ${!cameraActive ? "hidden" : ""}`}
        />
        <canvas ref={canvasRef} className="hidden" />

        {!cameraActive && (
          <div className="text-gray-400 flex flex-col items-center gap-2">
            <CameraOff size={32} />
            <span className="text-sm">Camera off</span>
          </div>
        )}

        {capturing && (
          <div className="absolute top-2 right-2 flex items-center gap-1 bg-red-500 text-white text-xs px-2 py-1 rounded-full">
            <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
            Recording
          </div>
        )}
      </div>

      {cameraError && (
        <p className="text-red-500 text-xs px-3 py-1">{cameraError}</p>
      )}

      <div className="flex gap-2 p-3">
        {!cameraActive ? (
          <button
            onClick={startCamera}
            className="flex-1 flex items-center justify-center gap-2 py-2 rounded-lg
                       bg-primary-600 text-white text-sm font-medium hover:bg-primary-700"
          >
            <Camera size={16} /> Start Camera
          </button>
        ) : (
          <>
            <button
              onClick={capturing ? () => stopCapture(sessionId ?? "") : startCapture}
              className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-medium
                ${capturing
                  ? "bg-red-500 text-white hover:bg-red-600"
                  : "bg-green-500 text-white hover:bg-green-600"
                }`}
            >
              {capturing ? (
                <><Loader2 size={16} className="animate-spin" /> Recognising…</>
              ) : (
                <><Camera size={16} /> Start Signing</>
              )}
            </button>
            <button
              onClick={stopCamera}
              className="px-3 py-2 rounded-lg border border-gray-300 dark:border-slate-600 text-sm text-gray-600 dark:text-gray-300 hover:bg-gray-50"
            >
              <CameraOff size={16} />
            </button>
          </>
        )}
      </div>
    </div>
  );
}

"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { db } from "@/lib/db";
import { GazeAACGrid } from "@/components/aac/GazeAACGrid";
import { SentenceStrip } from "@/components/aac/SentenceStrip";
import { QuickNeedsBar } from "@/components/aac/QuickNeedsBar";
import { BackendStatusBar } from "@/components/shared/BackendStatusBar";

export default function EyeGazeLivePage() {
  const router = useRouter();

  useEffect(() => {
    db.calibrationProfiles.get("default").then((profile) => {
      if (!profile || profile.calibrationStatus !== "completed" || !profile.affine) {
        router.replace("/eye-gaze");
      }
    });
  }, [router]);

  return (
    <main className="min-h-screen flex flex-col bg-slate-50">
      <BackendStatusBar />
      <QuickNeedsBar />
      <div className="p-4 md:p-6 max-w-7xl mx-auto w-full flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-blue-700">Live eye-gaze communicator</p>
            <h1 className="text-2xl md:text-3xl font-bold text-slate-900">Communication board</h1>
          </div>
          <button
            className="rounded-xl border-2 border-blue-200 bg-white px-4 py-3 font-bold text-blue-800"
            onClick={() => {
              sessionStorage.setItem("taptalk_calibration_started", "true");
              sessionStorage.setItem("taptalk_calibration_return", "/eye-gaze/live");
              router.push("/calibration");
            }}
          >
            Recalibrate
          </button>
        </div>
        <SentenceStrip />
        <GazeAACGrid />
      </div>
    </main>
  );
}

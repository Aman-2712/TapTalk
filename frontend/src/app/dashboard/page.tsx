"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { AACGrid } from "@/components/aac/AACGrid";
import { GazeAACGrid } from "@/components/aac/GazeAACGrid";
import { SentenceStrip } from "@/components/aac/SentenceStrip";
import { QuickNeedsBar } from "@/components/aac/QuickNeedsBar";
import { BackendStatusBar } from "@/components/shared/BackendStatusBar";
import { db } from "@/lib/db";

export default function DashboardPage() {
  const router = useRouter();

  useEffect(() => {
    db.calibrationProfiles.get("default").then((profile) => {
      if (!profile || profile.calibrationStatus !== "completed") {
        router.replace("/eye-gaze");
      } else if (profile.affine) {
        router.replace("/eye-gaze/live");
      }
    });
  }, [router]);

  return (
    <main className="min-h-screen flex flex-col">
      <BackendStatusBar />
      <QuickNeedsBar />
      <div className="flex flex-col gap-4 p-4">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">Communication dashboard</h1>
          <button className="aac-card px-4" onClick={() => {
            sessionStorage.setItem("taptalk_calibration_started", "true");
            sessionStorage.setItem("taptalk_calibration_return", "/eye-gaze/live");
            router.push("/calibration");
          }}>Recalibrate</button>
        </div>
        <SentenceStrip />
        <GazeAACGrid />
        <div className="hidden">
          <AACGrid />
        </div>
      </div>
    </main>
  );
}

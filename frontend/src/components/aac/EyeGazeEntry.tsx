"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AACGrid } from "@/components/aac/AACGrid";
import { SentenceStrip } from "@/components/aac/SentenceStrip";
import { db, seedDefaultVocabulary } from "@/lib/db";
import { usePreferences } from "@/lib/store";

export function EyeGazeEntry() {
  const router = useRouter();
  const { aac_grid_size, setGridSize, high_contrast, setHighContrast } = usePreferences();
  const [status, setStatus] = useState<"NOT CALIBRATED" | "CALIBRATED">("NOT CALIBRATED");

  useEffect(() => {
    seedDefaultVocabulary();
    db.calibrationProfiles.get("default").then((profile) => {
      if (profile?.calibrationStatus === "completed" && profile.affine) setStatus("CALIBRATED");
    });
  }, []);

  function beginCalibration() {
    sessionStorage.setItem("taptalk_calibration_started", "true");
    sessionStorage.setItem("taptalk_calibration_return", "/eye-gaze");
    router.push("/calibration");
  }

  return (
    <main className={`min-h-screen bg-slate-50 ${high_contrast ? "contrast-125" : ""}`}>
      <header className="border-b bg-white px-4 py-4 md:px-8">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-bold text-blue-700">TapTalk</p>
            <h1 className="text-2xl md:text-3xl font-bold text-slate-900">Eye-Gaze Communication</h1>
          </div>
          <span className={`rounded-full px-4 py-2 text-sm font-bold ${status === "CALIBRATED" ? "bg-green-100 text-green-800" : "bg-amber-100 text-amber-900"}`}>
            {status}
          </span>
        </div>
      </header>

      <div className="max-w-7xl mx-auto p-4 md:p-8 grid lg:grid-cols-[minmax(0,1fr)_280px] gap-6">
        <section className="min-w-0">
          <div className="mb-4">
            <p className="text-slate-600 max-w-2xl">
              Use your webcam and calibrated gaze to highlight and select communication cards. The interface works with mouse or keyboard even without tracking.
            </p>
          </div>
          <SentenceStrip />
          <div className="mt-4">
            <AACGrid />
          </div>
        </section>

        <aside className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <h2 className="font-bold text-slate-900">Eye-gaze setup</h2>
            <p className="mt-2 text-sm text-slate-600">Status: <strong>{status}</strong></p>
            <button
              className="mt-4 w-full rounded-xl bg-blue-600 px-4 py-3 font-bold text-white hover:bg-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-200"
              onClick={beginCalibration}
            >
              Calibrate Eye Tracking
            </button>
            {status === "CALIBRATED" && (
              <button
                className="mt-2 w-full rounded-xl border-2 border-green-600 px-4 py-3 font-bold text-green-800"
                onClick={() => router.push("/eye-gaze/live")}
              >
                Open Live Eye-Gaze
              </button>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <h2 className="font-bold text-slate-900">Accessibility</h2>
            <label className="mt-3 flex items-center justify-between gap-3 text-sm">
              High contrast
              <input type="checkbox" checked={high_contrast} onChange={(event) => setHighContrast(event.target.checked)} />
            </label>
            <label className="mt-3 block text-sm">
              Grid size
              <select
                className="mt-1 w-full rounded-lg border p-2"
                value={aac_grid_size}
                onChange={(event) => setGridSize(event.target.value)}
              >
                {["2x2", "3x3", "4x4", "5x5", "6x6"].map((size) => (
                  <option key={size} value={size}>{size}</option>
                ))}
              </select>
            </label>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <h2 className="font-bold text-slate-900">Alternative input</h2>
            <p className="mt-2 text-sm text-slate-600">The board remains usable by touch, mouse, keyboard, and switch-compatible controls.</p>
          </div>
        </aside>
      </div>
    </main>
  );
}

"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const RETURN_PATH_KEY = "taptalk_eye_gaze_return_path";
const STARTED_KEY = "taptalk_eye_gaze_setup_started";

function getReturnPath() {
  const value = sessionStorage.getItem(RETURN_PATH_KEY);
  return value === "/eye-gaze/live" ? value : "/eye-gaze";
}

export function CalibrationRoute() {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    if (sessionStorage.getItem(STARTED_KEY) !== "true") {
      router.replace("/eye-gaze");
      return;
    }
    // Component state intentionally starts at the camera step after refresh.
    setAuthorized(true);
  }, [router]);

  function leaveCalibration() {
    const destination = getReturnPath();
    sessionStorage.removeItem(STARTED_KEY);
    sessionStorage.removeItem(RETURN_PATH_KEY);
    router.replace(destination);
  }

  if (!authorized) {
    return <main className="min-h-screen bg-cloud p-8" aria-live="polite">Opening eye-gaze setup…</main>;
  }

  return (
    <main className="min-h-screen bg-cloud px-4 py-8 text-pine sm:px-8">
      <div className="mx-auto max-w-5xl">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <Link href="/eye-gaze" className="text-sm font-bold text-pine-3 hover:underline">TapTalk / Eye-Gaze</Link>
            <h1 className="mt-2 font-display text-3xl font-extrabold">Eye-tracking calibration</h1>
          </div>
          <button type="button" onClick={leaveCalibration} className="min-h-11 rounded-xl border-2 border-pine/30 bg-white px-4 font-bold">
            Cancel and go back
          </button>
        </header>

        <ol className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-4" aria-label="Calibration stages">
          {["Camera check", "Face and eyes", "Calibration targets", "Verification"].map((stage, index) => (
            <li key={stage} className={`rounded-xl border-2 p-3 text-sm ${index === 0 ? "border-pine bg-mint-soft font-extrabold" : "border-cloud-border bg-white text-pine/65"}`}>
              <span className="block text-xs uppercase tracking-wide">Step {index + 1}</span>
              <span>{stage}</span>
            </li>
          ))}
        </ol>

        <section className="mt-6 grid gap-6 rounded-2xl border border-cloud-border bg-white p-5 shadow-sm lg:grid-cols-2 lg:p-7">
          <div className="flex min-h-64 items-center justify-center rounded-xl border-2 border-pine/25 bg-pine p-6 text-center text-cloud">
            <div>
              <span aria-hidden="true" className="text-5xl">◉</span>
              <p className="mt-3 font-bold">Camera preview will appear here</p>
              <p className="mt-1 text-sm text-cloud/70">No camera is requested until you explicitly start it.</p>
            </div>
          </div>
          <div className="flex flex-col justify-center">
            <h2 className="text-xl font-extrabold">Step 1 · Camera check</h2>
            <p className="mt-3 leading-6 text-pine/75">
              This route shell establishes the user-controlled navigation. Camera access and tracking will be added in the next implementation task.
            </p>
            <p className="mt-3 rounded-lg bg-cloud-card p-3 text-sm font-semibold" role="status">
              Camera status: Not started
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <button type="button" disabled className="min-h-12 rounded-xl bg-pine px-5 font-extrabold text-cloud opacity-50">
                Start Camera (not enabled yet)
              </button>
              <button type="button" onClick={leaveCalibration} className="min-h-12 rounded-xl border-2 border-pine/30 px-5 font-bold">
                Use touch or scanning instead
              </button>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}

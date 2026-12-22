"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

interface StoredEyeGazeProfile {
  calibrationStatus: "completed";
  mapping: Record<string, unknown>;
  completedAt: string;
}

function readValidProfile(): StoredEyeGazeProfile | null {
  try {
    const raw = window.localStorage.getItem("taptalk-eye-gaze-profile");
    if (!raw) return null;
    const value = JSON.parse(raw) as Partial<StoredEyeGazeProfile>;
    if (
      value.calibrationStatus !== "completed" ||
      !value.mapping ||
      typeof value.mapping !== "object" ||
      !value.completedAt ||
      Number.isNaN(Date.parse(value.completedAt))
    ) return null;
    return value as StoredEyeGazeProfile;
  } catch {
    return null;
  }
}

export function LiveRoute() {
  const router = useRouter();
  const [profileChecked, setProfileChecked] = useState(false);

  useEffect(() => {
    if (!readValidProfile()) {
      router.replace("/eye-gaze");
      return;
    }
    setProfileChecked(true);
  }, [router]);

  if (!profileChecked) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-cloud p-6 text-pine" aria-live="polite">
        Checking eye-gaze calibration profile…
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-cloud p-6 text-pine">
      <div className="mx-auto max-w-4xl rounded-2xl border border-cloud-border bg-white p-8">
        <h1 className="font-display text-3xl font-extrabold">Live eye-gaze communicator</h1>
        <p className="mt-3 text-pine/75">A valid profile is available. Live tracking will be introduced in a later task.</p>
        <Link href="/eye-gaze" className="mt-5 inline-flex min-h-12 items-center rounded-xl bg-pine px-5 font-bold text-cloud">
          Back to Eye-Gaze
        </Link>
      </div>
    </main>
  );
}

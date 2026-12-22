"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { AACGrid } from "@/components/aac/AACGrid";
import { SentenceStrip } from "@/components/aac/SentenceStrip";
import { SignCamera } from "@/components/sign/SignCamera";
import { TranslationDisplay } from "@/components/translation/TranslationDisplay";
import { BackendStatusBar } from "@/components/shared/BackendStatusBar";
import { QuickNeedsBar } from "@/components/aac/QuickNeedsBar";
import { seedDefaultVocabulary } from "@/lib/db";
import { db } from "@/lib/db";

export default function HomePage() {
  const router = useRouter();
  useEffect(() => {
    seedDefaultVocabulary();
    db.calibrationProfiles.get("default").then((profile) => {
      if (!profile || profile.calibrationStatus !== "completed") {
        router.replace("/calibration");
        return;
      }
      router.replace("/dashboard");
    });
  }, [router]);

  return (
    <main className="min-h-screen flex flex-col">
      <BackendStatusBar />

      {/* Emergency Quick Bar — always accessible */}
      <QuickNeedsBar />

      <div className="flex flex-1 flex-col md:flex-row gap-4 p-4">
        {/* Left: AAC Grid + Sentence Builder */}
        <section className="flex flex-col gap-4 flex-1">
          <SentenceStrip />
          <AACGrid />
        </section>

        {/* Right: Sign Language + Translation */}
        <section className="flex flex-col gap-4 w-full md:w-80 lg:w-96">
          <SignCamera />
          <TranslationDisplay />
        </section>
      </div>
    </main>
  );
}

"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Download, Smartphone, WifiOff } from "lucide-react";
import {
  downloadBlinkPackForOffline,
  isBlinkPackDownloaded,
} from "@/lib/blinkEngine";

export function MobilePackPrompt() {
  const [downloaded, setDownloaded] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusLabel, setStatusLabel] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    isBlinkPackDownloaded().then(setDownloaded);
  }, []);

  async function handleDownload() {
    setDownloading(true);
    setErrorMsg("");
    setProgress(5);
    const ok = await downloadBlinkPackForOffline((pct, label) => {
      setProgress(pct);
      setStatusLabel(label);
    });
    setDownloading(false);
    if (ok) {
      setDownloaded(true);
    } else {
      setErrorMsg(
        "Download interrupted — check your connection and try again."
      );
    }
  }

  return (
    <section className="rounded-3xl bg-pine bg-pine-grid p-6 text-cloud sm:p-7">
      <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">
        <div className="flex items-start gap-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-pine-2 text-mint">
            {downloaded ? (
              <CheckCircle2 className="h-6 w-6" />
            ) : (
              <Smartphone className="h-6 w-6" />
            )}
          </span>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-display text-lg font-extrabold text-cloud">
                {downloaded
                  ? "Blink Camera Pack Ready Offline"
                  : "Download Blink Camera Pack for Mobile & Laptop"}
              </h3>
              <span className="inline-flex items-center gap-1 rounded-full bg-pine-2 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-mint">
                <WifiOff className="h-3 w-3" />
                {downloaded ? "Cached Locally" : "~17 MB One-Time"}
              </span>
            </div>
            <p className="max-w-2xl text-xs leading-relaxed text-cloud/72 sm:text-sm">
              {downloaded
                ? "Eye-blink, dominant/bilateral-squint tracking, head-pose, and blendshape models are saved on this device. Camera tracking runs privately with zero internet."
                : "Using TapTalk on a mobile phone or laptop? Download the MediaPipe eye-tracking WASM runtime & face model once so Blink works 100% offline anywhere."}
            </p>
          </div>
        </div>

        {!downloaded && (
          <button
            type="button"
            disabled={downloading}
            onClick={handleDownload}
            className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-mint px-5 text-sm font-extrabold text-pine transition hover:brightness-105 disabled:opacity-60 cursor-pointer"
          >
            <Download className="h-4 w-4" />
            <span>{downloading ? `Downloading ${progress}%` : "Download Pack"}</span>
          </button>
        )}
      </div>

      {downloading && (
        <div className="mt-5 space-y-1.5">
          <div className="h-2 w-full overflow-hidden rounded-full bg-pine-2">
            <div
              className="h-full rounded-full bg-mint transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="font-mono text-[11px] font-semibold text-mint">
            {statusLabel}
          </p>
        </div>
      )}

      {errorMsg && (
        <p className="mt-3 text-xs font-bold text-[#FACC15]">{errorMsg}</p>
      )}
    </section>
  );
}

"use client";

import { useEffect } from "react";
import { useTapTalkStore } from "@/store/useTapTalkStore";

export function SwRegister() {
  const setOnline = useTapTalkStore((state) => state.setOnline);
  const contrast = useTapTalkStore((state) => state.accessibility.contrast);

  useEffect(() => {
    setOnline(navigator.onLine);
    const handleOnline = () => setOnline(true);
    const handleOffline = () => setOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Silent in dev if SW registration is skipped
      });
    }

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [setOnline]);

  useEffect(() => {
    document.documentElement.setAttribute("data-contrast", contrast);
  }, [contrast]);

  return null;
}

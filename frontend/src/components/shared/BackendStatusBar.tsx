"use client";

import { useEffect } from "react";
import { Wifi, WifiOff, AlertCircle } from "lucide-react";
import { useSignStore } from "@/lib/store";
import { getHealth } from "@/lib/api-client";

export function BackendStatusBar() {
  const { backendStatus, setBackendStatus } = useSignStore();

  useEffect(() => {
    const check = async () => {
      try {
        await getHealth();
        setBackendStatus("connected");
      } catch {
        setBackendStatus("disconnected");
      }
    };
    check();
    const interval = setInterval(check, 30_000);
    return () => clearInterval(interval);
  }, [setBackendStatus]);

  if (backendStatus === "connected") {
    return (
      <div className="flex items-center gap-1.5 px-4 py-1.5 bg-green-50 dark:bg-green-950 border-b border-green-200 dark:border-green-800 text-xs text-green-700 dark:text-green-300">
        <Wifi size={12} />
        <span>TapTalk AI — connected</span>
      </div>
    );
  }

  if (backendStatus === "error") {
    return (
      <div className="flex items-center gap-1.5 px-4 py-1.5 bg-red-50 dark:bg-red-950 border-b border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300">
        <AlertCircle size={12} />
        <span>Backend error — sign recognition unavailable. AAC board works offline.</span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-1.5 px-4 py-1.5 bg-gray-50 dark:bg-slate-900 border-b border-gray-200 dark:border-slate-700 text-xs text-gray-500 dark:text-gray-400">
      <WifiOff size={12} />
      <span>Backend offline — AAC board works without connection</span>
    </div>
  );
}

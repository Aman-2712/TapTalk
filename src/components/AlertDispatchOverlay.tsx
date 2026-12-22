"use client";

import { useCallback, useEffect, useState } from "react";
import {
  BellRing,
  CheckCircle2,
  Phone,
  Smartphone,
  Volume2,
  X,
} from "lucide-react";
import {
  formatPhoneDisplay,
  playAlertChime,
  requestNotificationPermission,
  requestShakePermission,
  sendDemoBrowserNotification,
  stopAlertChime,
  subscribeShakeToStop,
  triggerHaptic,
  type AlertChimePattern,
} from "@/lib/alertEngine";
import {
  dispatchBackendAlert,
  type AlertChannelStatus,
} from "@/lib/backendApi";
import type { EmergencyContact } from "@/types/aac";

export interface ActiveAlertPayload {
  needLabel: string;
  spokenMessage: string;
  chimePattern: AlertChimePattern;
  source: string;
  triggeredAt: number;
}

interface AlertDispatchOverlayProps {
  alert: ActiveAlertPayload | null;
  contacts: EmergencyContact[];
  repeatSeconds: 5 | 10;
  onChangeRepeat: (secs: 5 | 10) => void;
  onDismiss: (stoppedBy: "shake" | "respond" | "manual") => void;
}

export function AlertDispatchOverlay({
  alert,
  contacts,
  repeatSeconds,
  onChangeRepeat,
  onDismiss,
}: AlertDispatchOverlayProps) {
  const [countdown, setCountdown] = useState<number>(repeatSeconds);
  const [ringCount, setRingCount] = useState<number>(1);
  const [calmedBy, setCalmedBy] = useState<string | null>(null);
  const [shakeEnabled, setShakeEnabled] = useState<boolean>(true);
  const [osNotifStatus, setOsNotifStatus] = useState<string>(() =>
    typeof window !== "undefined" && "Notification" in window
      ? Notification.permission
      : "unsupported"
  );
  const [channelStatuses, setChannelStatuses] = useState<AlertChannelStatus[]>(
    []
  );
  const [soundMode, setSoundMode] = useState<AlertChimePattern>(
    alert?.chimePattern ?? "taptalk-signature"
  );

  const stopAlert = useCallback(
    (how: "shake" | "respond" | "manual") => {
      stopAlertChime();
      setCalmedBy(
        how === "shake"
          ? "Stopped by Shake — Help is on the way!"
          : "Response confirmed — Alarm calmed down."
      );
      triggerHaptic([80, 50, 80]);
      window.setTimeout(() => {
        setCalmedBy(null);
        onDismiss(how);
      }, 1300);
    },
    [onDismiss]
  );

  // Fire initial chime + demo notification + reset countdown when a new alert starts
  useEffect(() => {
    if (!alert) return;
    setRingCount(1);
    setCountdown(repeatSeconds);
    setCalmedBy(null);
    setSoundMode(alert.chimePattern);

    playAlertChime(alert.chimePattern);
    triggerHaptic([200, 80, 200, 80, 200]);
    const sent = sendDemoBrowserNotification(
      `🚨 TapTalk Alert: ${alert.needLabel}`,
      `${alert.spokenMessage} — Demo sent to ${contacts.length} emergency contacts.`,
      1
    );
    if (sent) setOsNotifStatus("sent");

    void dispatchBackendAlert({
      needLabel: alert.needLabel,
      spokenMessage: alert.spokenMessage,
      chimePattern: alert.chimePattern,
      source: alert.source,
      contacts: contacts.map((c) => ({ name: c.name, phone: c.phone })),
    }).then((channels) => setChannelStatuses(channels));

    return () => stopAlertChime();
  }, [alert, contacts, repeatSeconds]);

  // Repeat alarm automatically every 5s or 10s until a caregiver responds or shakes to stop
  useEffect(() => {
    if (!alert || calmedBy) return;

    let remaining = repeatSeconds;
    setCountdown(remaining);

    const timer = window.setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        remaining = repeatSeconds;
        setCountdown(remaining);
        setRingCount((r) => {
          const nextRing = r + 1;
          playAlertChime(soundMode);
          triggerHaptic([240, 80, 240, 80, 240]);
          sendDemoBrowserNotification(
            `🚨 Repeat Alert #${nextRing}: ${alert.needLabel}`,
            `No response yet — alerting ${contacts.length} emergency contacts again.`,
            nextRing
          );
          return nextRing;
        });
      } else {
        setCountdown(remaining);
      }
    }, 1000);

    return () => window.clearInterval(timer);
  }, [alert, calmedBy, contacts.length, repeatSeconds, soundMode]);

  // Real phone accelerometer Shake-to-Stop + Space/Esc quick stop
  useEffect(() => {
    if (!alert || calmedBy || !shakeEnabled) return;
    const unsubscribe = subscribeShakeToStop(() => {
      stopAlert("shake");
    });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === " ") {
        e.preventDefault();
        stopAlert("shake");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      unsubscribe();
      window.removeEventListener("keydown", onKey);
    };
  }, [alert, calmedBy, shakeEnabled, stopAlert]);

  if (!alert) return null;

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-label={`Emergency alert for ${alert.needLabel}`}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[#061814]/90 p-4 backdrop-blur-md"
    >
      {/* Pulsing visual alarm halo while active */}
      {!calmedBy && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 animate-pulse bg-[radial-gradient(circle_at_center,rgba(239,68,68,0.18),transparent_65%)]"
        />
      )}
      <div
        className={`relative w-full max-w-xl rounded-3xl bg-pine-1 p-6 text-cloud shadow-2xl transition-all sm:p-8 ${
          calmedBy
            ? "ring-2 ring-mint/70"
            : "ring-4 ring-amber-400/80 shadow-[0_0_60px_rgba(251,191,36,0.28)]"
        }`}
      >
        <button
          type="button"
          onClick={() => stopAlert("manual")}
          aria-label="Close alert"
          className="absolute right-4 top-4 inline-flex h-9 w-9 items-center justify-center rounded-xl bg-pine-2 text-cloud/75 hover:bg-pine-3 hover:text-cloud cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        {calmedBy ? (
          <div className="flex flex-col items-center gap-4 py-10 text-center">
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-mint text-pine">
              <CheckCircle2 className="h-9 w-9" />
            </span>
            <h2 className="font-display text-2xl font-extrabold text-cloud">
              {calmedBy}
            </h2>
            <p className="text-sm text-cloud/70">
              All {contacts.length} contacts updated. Returning calmly to your
              board…
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Header */}
            <div className="flex items-start gap-4 pr-8">
              <span className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-mint text-pine">
                <BellRing className="h-6 w-6 animate-bounce" />
              </span>
              <div>
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-mint">
                  Demo Alert Broadcast • Ring #{ringCount} • Via {alert.source}
                </p>
                <h2 className="font-display text-2xl font-extrabold text-cloud sm:text-3xl">
                  {alert.needLabel}
                </h2>
                <p className="mt-1 text-sm text-cloud/80">
                  &ldquo;{alert.spokenMessage}&rdquo;
                </p>
              </div>
            </div>

            {/* Repeat Timer Selector + Countdown */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-pine-2/80 px-4 py-3">
              <div className="flex items-center gap-2 text-xs font-bold text-cloud">
                <Volume2 className="h-4 w-4 text-mint" />
                <span>
                  Next repeat alarm in{" "}
                  <strong className="font-display text-base text-mint">
                    {countdown}s
                  </strong>{" "}
                  if no response
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex rounded-xl bg-pine p-0.5 text-[10px] font-extrabold">
                  {(
                    [
                      { id: "taptalk-signature", label: "TapTalk Tone" },
                      { id: "emergency", label: "SOS Siren" },
                      { id: "urgent", label: "Care Chime" },
                    ] as const
                  ).map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        setSoundMode(s.id);
                        playAlertChime(s.id);
                      }}
                      className={`rounded-lg px-2 py-1 transition cursor-pointer ${
                        soundMode === s.id
                          ? "bg-mint text-pine"
                          : "text-cloud/70 hover:text-cloud"
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
                <div className="inline-flex rounded-xl bg-pine p-0.5 text-[11px] font-extrabold">
                {([5, 10] as const).map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => {
                      onChangeRepeat(sec);
                      setCountdown(sec);
                    }}
                    className={`rounded-lg px-2.5 py-1 transition cursor-pointer ${
                      repeatSeconds === sec
                        ? "bg-mint text-pine"
                        : "text-cloud/70 hover:text-cloud"
                    }`}
                  >
                    {sec}s
                  </button>
                ))}
                </div>
              </div>
            </div>

            {/* Emergency Contacts Receiving Notification */}
            <div className="space-y-2">
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-cloud/55">
                Dispatched To ({contacts.length} Contacts)
              </p>
              <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {contacts.map((c) => (
                  <li
                    key={c.id}
                    className="flex items-center justify-between gap-2 rounded-xl bg-pine px-3 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-extrabold text-cloud">
                        {c.name}
                      </p>
                      <p className="inline-flex items-center gap-1 font-mono text-[11px] text-mint">
                        <Phone className="h-3 w-3" />
                        {formatPhoneDisplay(c.phone)}
                      </p>
                      {c.email && (
                        <p className="truncate font-mono text-[10px] text-cloud/65">
                          {c.email}
                        </p>
                      )}
                    </div>
                    <span className="shrink-0 rounded-full bg-mint/20 px-2 py-0.5 text-[10px] font-bold text-mint">
                      {channelStatuses.some((ch) => ch.status === "SENT")
                        ? "SMS/Email Sent"
                        : "Alerted"}
                    </span>
                  </li>
                ))}
              </ul>
              {channelStatuses.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {channelStatuses.map((ch) => (
                    <span
                      key={ch.channel}
                      title={ch.detail}
                      className={`rounded-lg px-2 py-1 font-mono text-[10px] font-bold ${
                        ch.status === "SENT"
                          ? "bg-mint/20 text-mint"
                          : "bg-pine-2 text-cloud/70"
                      }`}
                    >
                      {ch.channel.toUpperCase()}: {ch.status}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Shake-to-Stop + Caregiver Respond Actions */}
            <div className="flex flex-col gap-2.5 sm:flex-row">
              <button
                type="button"
                onClick={() => stopAlert("shake")}
                className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-mint px-5 text-sm font-extrabold text-pine transition hover:brightness-105 cursor-pointer"
              >
                <Smartphone className="h-4 w-4" />
                <span>Shake to Stop Alarm</span>
              </button>
              <button
                type="button"
                onClick={() => stopAlert("respond")}
                className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-pine-2 px-5 text-sm font-bold text-cloud transition hover:bg-pine-3 cursor-pointer"
              >
                <CheckCircle2 className="h-4 w-4 text-mint" />
                <span>I&apos;m Responding</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-cloud/65">
              <span>
                {osNotifStatus === "sent" || osNotifStatus === "granted"
                  ? "OS notification banner active ✓"
                  : "Enable OS notifications for popup banners:"}
              </span>
              <div className="flex items-center gap-3">
                {osNotifStatus !== "sent" && osNotifStatus !== "granted" && osNotifStatus !== "unsupported" && (
                  <button
                    type="button"
                    onClick={async () => {
                      const perm = await requestNotificationPermission();
                      setOsNotifStatus(perm);
                      if (perm === "granted") {
                        sendDemoBrowserNotification(
                          `🚨 TapTalk Alert: ${alert.needLabel}`,
                          `${alert.spokenMessage} — Sent to ${contacts.length} emergency contacts.`,
                          ringCount
                        );
                        setOsNotifStatus("sent");
                      }
                    }}
                    className="font-bold text-mint underline cursor-pointer"
                  >
                    Enable OS Alerts
                  </button>
                )}
                <button
                  type="button"
                  onClick={async () => {
                    const ok = await requestShakePermission();
                    setShakeEnabled(ok);
                  }}
                  className="font-bold text-mint underline cursor-pointer"
                >
                  {shakeEnabled ? "Shake ready" : "Enable shake"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

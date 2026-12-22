export type AlertChimePattern = "soft" | "urgent" | "emergency";

export const MAX_EMERGENCY_CONTACTS = 6;
export const DEFAULT_REPEAT_SECONDS = 5;

/**
 * Plays a distinct offline Web Audio API notification chime (zero external MP3 needed).
 */
export function playAlertChime(pattern: AlertChimePattern = "urgent"): void {
  if (typeof window === "undefined") return;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return;

  try {
    const ctx = new AudioCtx();
    const sequences: Record<AlertChimePattern, number[]> = {
      soft: [523.25, 659.25], // C5 -> E5 calm ping
      urgent: [587.33, 880.0, 1174.66], // D5 -> A5 -> D6 alert chime
      emergency: [880.0, 659.25, 880.0, 1174.66], // high-priority dual-pulse alarm
    };
    const notes = sequences[pattern];
    notes.forEach((freq, idx) => {
      const start = ctx.currentTime + idx * 0.14;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = pattern === "emergency" ? "triangle" : "sine";
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(
        pattern === "emergency" ? 0.24 : 0.18,
        start + 0.03
      );
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.38);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.4);
    });
  } catch {
    // Ignore audio context autoplay blocks
  }
}

export function triggerHaptic(pattern: number | number[]): void {
  if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
    try {
      navigator.vibrate(pattern);
    } catch {
      // Unsupported device
    }
  }
}

export async function requestNotificationPermission(): Promise<NotificationPermission | "unsupported"> {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "unsupported";
  }
  if (Notification.permission === "granted") return "granted";
  try {
    return await Notification.requestPermission();
  } catch {
    return "denied";
  }
}

export function sendDemoBrowserNotification(title: string, body: string): boolean {
  if (typeof window === "undefined" || !("Notification" in window)) return false;
  if (Notification.permission !== "granted") return false;
  try {
    new Notification(title, {
      body,
      icon: "/icon-192.png",
      badge: "/icon-192.png",
      tag: "taptalk-blink-alert",
      requireInteraction: false,
    });
    return true;
  } catch {
    return false;
  }
}

/**
 * Formats an Indian or international phone number cleanly for demo SMS display.
 */
export function formatPhoneDisplay(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 10) {
    return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
  }
  return phone;
}

/**
 * Requests iOS 13+ DeviceMotion permission when required before shake-to-stop works.
 */
export async function requestShakePermission(): Promise<boolean> {
  if (typeof window === "undefined") return false;
  const DME = DeviceMotionEvent as unknown as {
    requestPermission?: () => Promise<"granted" | "denied">;
  };
  if (typeof DME?.requestPermission === "function") {
    try {
      const res = await DME.requestPermission();
      return res === "granted";
    } catch {
      return false;
    }
  }
  return true;
}

/**
 * Subscribes to phone accelerometer shakes (similar to Instagram Shake-to-Reveal)
 * and invokes `onShake` whenever linear acceleration magnitude exceeds threshold.
 */
export function subscribeShakeToStop(
  onShake: () => void,
  threshold = 18
): () => void {
  if (typeof window === "undefined") return () => {};
  let lastTrigger = 0;

  const handler = (event: DeviceMotionEvent) => {
    const acc = event.accelerationIncludingGravity || event.acceleration;
    if (!acc) return;
    const x = acc.x ?? 0;
    const y = acc.y ?? 0;
    const z = acc.z ?? 0;
    const magnitude = Math.sqrt(x * x + y * y + z * z);

    // Subtract ~9.8 gravity baseline if using accelerationIncludingGravity
    const delta = event.acceleration ? magnitude : Math.abs(magnitude - 9.81);
    const now = Date.now();
    if (delta >= threshold && now - lastTrigger > 900) {
      lastTrigger = now;
      onShake();
    }
  };

  window.addEventListener("devicemotion", handler);
  return () => window.removeEventListener("devicemotion", handler);
}

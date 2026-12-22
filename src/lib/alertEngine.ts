export type AlertChimePattern = "soft" | "urgent" | "emergency" | "taptalk-signature";

export const MAX_EMERGENCY_CONTACTS = 6;
export const DEFAULT_REPEAT_SECONDS = 5;

let sharedAudioCtx: AudioContext | null = null;
const activeNodes = new Set<OscillatorNode>();

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx || sharedAudioCtx.state === "closed") {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === "suspended") {
    void sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

/**
 * Stops any currently ringing alarm oscillators immediately (e.g. on Shake-to-Stop).
 */
export function stopAlertChime(): void {
  for (const osc of activeNodes) {
    try {
      osc.stop();
    } catch {
      // Already stopped
    }
  }
  activeNodes.clear();
}

/**
 * Plays a distinct, unmistakable offline Web Audio API TapTalk alarm signature
 * so caregivers immediately recognize TapTalk alerts vs ordinary phone sounds.
 */
export function playAlertChime(pattern: AlertChimePattern = "taptalk-signature"): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    stopAlertChime();
    const patterns: Record<
      AlertChimePattern,
      { notes: number[]; step: number; dur: number; gain: number; wave: OscillatorType }
    > = {
      soft: {
        notes: [587.33, 880.0],
        step: 0.16,
        dur: 0.32,
        gain: 0.28,
        wave: "sine",
      },
      urgent: {
        notes: [783.99, 1046.5, 783.99, 1046.5],
        step: 0.18,
        dur: 0.28,
        gain: 0.36,
        wave: "triangle",
      },
      emergency: {
        notes: [987.77, 659.25, 987.77, 659.25, 1174.66, 880.0],
        step: 0.17,
        dur: 0.26,
        gain: 0.44,
        wave: "sawtooth",
      },
      "taptalk-signature": {
        // Unmistakable TapTalk double-tap bell + rising beacon chime
        notes: [659.25, 659.25, 987.77, 1318.51, 987.77, 1318.51],
        step: 0.14,
        dur: 0.22,
        gain: 0.42,
        wave: "triangle",
      },
    };
    const cfg = patterns[pattern];
    cfg.notes.forEach((freq, idx) => {
      const start = ctx.currentTime + idx * cfg.step;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = cfg.wave;
      osc.frequency.setValueAtTime(freq, start);
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(pattern === "emergency" ? 2600 : 3800, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(cfg.gain, start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, start + cfg.dur);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      activeNodes.add(osc);
      osc.onended = () => activeNodes.delete(osc);
      osc.start(start);
      osc.stop(start + cfg.dur + 0.02);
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

export function sendDemoBrowserNotification(
  title: string,
  body: string,
  ringNumber = 1
): boolean {
  if (typeof window === "undefined" || !("Notification" in window)) return false;
  if (Notification.permission !== "granted") return false;
  try {
    new Notification(title, {
      body,
      icon: "/icon-192.png",
      badge: "/icon-192.png",
      tag: `taptalk-blink-alert-${ringNumber}`,
      requireInteraction: true,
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
 * and invokes `onShake` whenever natural wrist-shake acceleration exceeds threshold.
 */
export function subscribeShakeToStop(
  onShake: () => void,
  threshold = 10.5
): () => void {
  if (typeof window === "undefined") return () => {};
  let lastTrigger = 0;

  const handler = (event: DeviceMotionEvent) => {
    const acc = event.acceleration || event.accelerationIncludingGravity;
    if (!acc) return;
    const x = acc.x ?? 0;
    const y = acc.y ?? 0;
    const z = acc.z ?? 0;
    const magnitude = Math.sqrt(x * x + y * y + z * z);

    // Subtract ~9.81 m/s^2 gravity baseline when using accelerationIncludingGravity
    const delta = event.acceleration ? magnitude : Math.abs(magnitude - 9.81);
    const now = Date.now();
    if (delta >= threshold && now - lastTrigger > 750) {
      lastTrigger = now;
      stopAlertChime();
      onShake();
    }
  };

  window.addEventListener("devicemotion", handler);
  return () => window.removeEventListener("devicemotion", handler);
}

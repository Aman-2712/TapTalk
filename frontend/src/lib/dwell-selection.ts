export interface DwellSample {
  x: number;
  y: number;
  confidence: number;
  targetId: string | null;
  timestamp: number;
}

export class DwellSelectionEngine {
  private dwellStartedAt: number | null = null;
  private lastTargetId: string | null = null;
  private lastSelectedAt = 0;

  constructor(
    private dwellDuration: number,
    private cooldownMs: number,
    private stabilityThreshold: number
  ) {}

  update(sample: DwellSample, now = performance.now()) {
    if (!sample.targetId || sample.confidence < 0.5) {
      this.dwellStartedAt = null;
      this.lastTargetId = null;
      return { progress: 0, completed: false, canceled: true };
    }

    if (this.lastTargetId !== sample.targetId) {
      this.dwellStartedAt = now;
      this.lastTargetId = sample.targetId;
    }

    const elapsed = now - (this.dwellStartedAt ?? now);
    if (now - this.lastSelectedAt < this.cooldownMs) {
      return { progress: 0, completed: false, canceled: false };
    }

    const progress = Math.max(0, Math.min(1, elapsed / this.dwellDuration));
    if (progress >= 1) {
      this.lastSelectedAt = now;
      this.dwellStartedAt = null;
      this.lastTargetId = null;
      return { progress: 1, completed: true, canceled: false };
    }

    return { progress, completed: false, canceled: false };
  }

  reset() {
    this.dwellStartedAt = null;
    this.lastTargetId = null;
  }
}

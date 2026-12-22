"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Download,
  Sparkles,
  Trash2,
} from "lucide-react";
import { AuthGate } from "@/components/AuthGate";
import { Navbar } from "@/components/home/Navbar";
import { db } from "@/lib/db";
import type { UsageLog } from "@/types/aac";

const WHO_CHECKLIST = [
  "Core everyday needs expressed within ≤ 3 taps",
  "Clear speech playback with user-controlled pacing",
  "Works reliably with Wi-Fi turned off (offline-first)",
  "Caregiver can personalize vocabulary & lock with PIN",
  "Adjustable grid density, contrast & interaction mode",
  "Supports user's preferred local language (EN / TE / HI)",
];

const SAMPLE_LOGS: Omit<UsageLog, "id">[] = [
  { timestamp: Date.now() - 3600_000 * 6, cardIds: ["need-water"], text: "Water", language: "en", tapsToExpress: 1, durationMs: 1200, offline: true },
  { timestamp: Date.now() - 3600_000 * 5, cardIds: ["need-help", "need-pain"], text: "Help Pain", language: "en", tapsToExpress: 2, durationMs: 1850, offline: true },
  { timestamp: Date.now() - 3600_000 * 4, cardIds: ["food-hungry"], text: "ఆకలి", language: "te", tapsToExpress: 1, durationMs: 1400, offline: false },
  { timestamp: Date.now() - 3600_000 * 3, cardIds: ["need-water"], text: "पानी", language: "hi", tapsToExpress: 1, durationMs: 1150, offline: true },
  { timestamp: Date.now() - 3600_000 * 2, cardIds: ["need-restroom"], text: "Restroom", language: "en", tapsToExpress: 2, durationMs: 1650, offline: true },
  { timestamp: Date.now() - 3600_000 * 1, cardIds: ["need-help"], text: "Help", language: "en", tapsToExpress: 1, durationMs: 980, offline: true },
];

function AnalyticsContent() {
  const [logs, setLogs] = useState<UsageLog[]>([]);
  const [checked, setChecked] = useState<boolean[]>(
    WHO_CHECKLIST.map((_, i) => i < 5)
  );

  async function loadLogs() {
    const items = await db.usageLogs.orderBy("timestamp").reverse().toArray();
    setLogs(items);
  }

  useEffect(() => {
    loadLogs();
  }, []);

  async function handleSeedSample() {
    await db.usageLogs.bulkAdd(SAMPLE_LOGS);
    await loadLogs();
  }

  async function handleClearLogs() {
    await db.usageLogs.clear();
    await loadLogs();
  }

  function handleExportCsv() {
    const header = "timestamp,text,language,tapsToExpress,durationMs,offline\n";
    const rows = logs
      .map(
        (l) =>
          `${new Date(l.timestamp).toISOString()},"${l.text.replace(/"/g, '""')}",${l.language},${l.tapsToExpress},${l.durationMs},${l.offline}`
      )
      .join("\n");
    const blob = new Blob([header + rows], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "taptalk-who-ata-report.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  const metrics = useMemo(() => {
    if (logs.length === 0) {
      return { total: 0, avgTaps: "—", avgTime: "—", offlinePct: "—" };
    }
    const total = logs.length;
    const avgTaps = (
      logs.reduce((s, l) => s + l.tapsToExpress, 0) / total
    ).toFixed(1);
    const avgTime = (
      logs.reduce((s, l) => s + l.durationMs, 0) /
      total /
      1000
    ).toFixed(2);
    const offlinePct = Math.round(
      (logs.filter((l) => l.offline).length / total) * 100
    );
    return { total, avgTaps, avgTime: `${avgTime}s`, offlinePct: `${offlinePct}%` };
  }, [logs]);

  const topPhrases = useMemo(() => {
    const counts = new Map<string, number>();
    for (const l of logs) {
      counts.set(l.text, (counts.get(l.text) || 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  }, [logs]);

  const maxPhraseCount = topPhrases[0]?.[1] || 1;
  const whoScore = Math.round(
    (checked.filter(Boolean).length / WHO_CHECKLIST.length) * 100
  );

  return (
    <div className="min-h-screen bg-cloud text-pine">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div className="space-y-2">
            <p className="font-display text-xs font-extrabold uppercase tracking-[0.2em] text-pine/65">
              Clinic Console &amp; Evaluation Metrics
            </p>
            <h1 className="font-display text-3xl font-extrabold tracking-tight text-pine sm:text-4xl">
              WHO ATA Analytics
            </h1>
            <p className="max-w-2xl text-sm text-pine/75">
              Live communication logs captured locally on{" "}
              <Link href="/board" className="font-bold underline">
                /board
              </Link>{" "}
              — helping caregivers and speech therapists measure independence
              without sending private data to the cloud.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleSeedSample}
              className="inline-flex h-11 items-center gap-1.5 rounded-xl border-2 border-pine bg-cloud-card px-4 text-xs font-extrabold text-pine transition hover:bg-mint-soft cursor-pointer"
            >
              <Sparkles className="h-4 w-4" />
              Load Sample Pilot
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={logs.length === 0}
              className="inline-flex h-11 items-center gap-1.5 rounded-xl bg-mint px-4 text-xs font-extrabold text-pine transition hover:opacity-90 disabled:opacity-40 cursor-pointer"
            >
              <Download className="h-4 w-4" />
              Export CSV
            </button>
            {logs.length > 0 && (
              <button
                type="button"
                onClick={handleClearLogs}
                aria-label="Clear logs"
                className="inline-flex h-11 w-11 items-center justify-center rounded-xl border-2 border-cloud-border bg-cloud-card text-pine hover:border-pine cursor-pointer"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* KPI Grid */}
        <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[
            { label: "Total Expressions", value: String(metrics.total) },
            { label: "Avg Taps / Message", value: metrics.avgTaps },
            { label: "Avg Response Time", value: metrics.avgTime },
            { label: "Offline Reliability", value: metrics.offlinePct },
          ].map((kpi) => (
            <div
              key={kpi.label}
              className="rounded-[24px] bg-pine p-5 text-cloud shadow-[0_6px_0_0_#34D399]"
            >
              <p className="font-display text-3xl font-extrabold text-mint">
                {kpi.value}
              </p>
              <p className="mt-1 text-xs font-semibold text-cloud/75">
                {kpi.label}
              </p>
            </div>
          ))}
        </section>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Top Phrases Chart */}
          <section className="rounded-[28px] border-2 border-cloud-border bg-cloud-card p-6 space-y-5 lg:col-span-6">
            <div className="flex items-center justify-between">
              <h2 className="inline-flex items-center gap-2 font-display text-lg font-extrabold text-pine">
                <Activity className="h-5 w-5" />
                Top Expressed Needs
              </h2>
              <span className="text-xs font-bold text-pine/60">Local DB</span>
            </div>

            {topPhrases.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-cloud-border bg-cloud p-8 text-center space-y-3">
                <p className="text-sm font-semibold text-pine/70">
                  No expressions logged yet. Speak a phrase on the board or load
                  sample pilot data to preview charts.
                </p>
                <Link
                  href="/board"
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-mint px-4 text-xs font-extrabold text-pine"
                >
                  Open Board <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {topPhrases.map(([text, count]) => (
                  <div key={text} className="space-y-1">
                    <div className="flex justify-between text-xs font-bold text-pine">
                      <span className="truncate">{text}</span>
                      <span>{count}×</span>
                    </div>
                    <div className="h-3 w-full overflow-hidden rounded-full bg-cloud">
                      <div
                        className="h-full rounded-full bg-pine"
                        style={{
                          width: `${Math.max(12, (count / maxPhraseCount) * 100)}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* WHO ATA Usability Checklist */}
          <section className="rounded-[28px] bg-pine p-6 text-cloud space-y-5 lg:col-span-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-extrabold">
                WHO ATA Evaluation Checklist
              </h2>
              <span className="rounded-full bg-mint px-3 py-1 font-display text-xs font-extrabold text-pine">
                {whoScore}%
              </span>
            </div>

            <div className="space-y-2.5">
              {WHO_CHECKLIST.map((item, idx) => (
                <button
                  key={item}
                  type="button"
                  onClick={() =>
                    setChecked((prev) =>
                      prev.map((v, i) => (i === idx ? !v : v))
                    )
                  }
                  className="flex w-full items-start gap-3 rounded-xl border border-cloud/15 bg-cloud/5 p-3 text-left text-sm transition hover:bg-cloud/10 cursor-pointer"
                >
                  <CheckCircle2
                    className={`mt-0.5 h-5 w-5 shrink-0 ${
                      checked[idx] ? "text-mint" : "text-cloud/35"
                    }`}
                  />
                  <span
                    className={
                      checked[idx] ? "font-semibold text-cloud" : "text-cloud/65"
                    }
                  >
                    {item}
                  </span>
                </button>
              ))}
            </div>
          </section>
        </div>

        {/* Recent Expressions Table */}
        <section className="rounded-[28px] border-2 border-cloud-border bg-cloud-card p-6 space-y-4">
          <h2 className="font-display text-lg font-extrabold text-pine">
            Recent Expression Log
          </h2>
          {logs.length === 0 ? (
            <p className="text-sm text-pine/65">
              Tap &ldquo;Speak&rdquo; on /board to record your first entry.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-cloud-border text-xs font-display uppercase tracking-wider text-pine/65">
                    <th className="py-2 pr-4">Phrase</th>
                    <th className="py-2 pr-4">Lang</th>
                    <th className="py-2 pr-4">Taps</th>
                    <th className="py-2 pr-4">Time</th>
                    <th className="py-2">Mode</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.slice(0, 12).map((log, i) => (
                    <tr
                      key={log.id ?? i}
                      className="border-b border-cloud-border/60 last:border-0"
                    >
                      <td className="py-2.5 pr-4 font-bold text-pine">
                        {log.text}
                      </td>
                      <td className="py-2.5 pr-4 uppercase text-xs font-bold text-pine/75">
                        {log.language}
                      </td>
                      <td className="py-2.5 pr-4 font-semibold">
                        {log.tapsToExpress}
                      </td>
                      <td className="py-2.5 pr-4 font-semibold">
                        {(log.durationMs / 1000).toFixed(2)}s
                      </td>
                      <td className="py-2.5">
                        <span className="rounded-full bg-mint-soft px-2.5 py-0.5 text-[11px] font-extrabold text-pine">
                          {log.offline ? "Offline" : "Online"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default function AnalyticsPage() {
  return (
    <AuthGate toolName="WHO ATA Analytics">
      <AnalyticsContent />
    </AuthGate>
  );
}

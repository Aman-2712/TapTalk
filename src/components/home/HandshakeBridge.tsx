import Link from "next/link";
import { ArrowRight, MessageSquareText, ScanEye, Volume2 } from "lucide-react";

const BRIDGE_STAGES = [
  {
    step: "01",
    title: "Gaze & Tap Input",
    description:
      "Every glance, dwell, switch scan, or single tap registers as clear communicative intent — zero physical strain required.",
    icon: ScanEye,
  },
  {
    step: "02",
    title: "Phrasal Composition",
    description:
      "TapTalk expands single concepts into natural, respectful phrases across English, Telugu, and Hindi — tailored to the moment.",
    icon: MessageSquareText,
  },
  {
    step: "03",
    title: "Verbal Voice Output",
    description:
      "Offline-ready speech synthesis voices each phrase immediately, giving every user a steady, dignified voice anywhere.",
    icon: Volume2,
  },
];

export function HandshakeBridge() {
  return (
    <section
      aria-labelledby="handshake-bridge-heading"
      className="relative overflow-x-clip bg-[#061814] text-[#ECEFED]"
    >
      {/* Subtle connecting hairline from EyeGazeChannel */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-[#34D399]/25 to-transparent"
      />

      <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-28">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-14">
          {/* Left: Seamless Halftone Handshake Visual */}
          <div className="relative lg:col-span-6">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-1/2 h-[300px] w-[360px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#34D399]/[0.07] blur-3xl"
            />
            <div className="relative mx-auto max-w-[520px] overflow-hidden rounded-3xl bg-[#061814]">
              <img
                src="/handshake-bridge.png"
                alt="Human hand meeting digital wireframe hand"
                className="block h-auto w-full select-none mix-blend-screen opacity-95"
              />
              {/* Soft edge vignette so image blends seamlessly into #061814 */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_58%,#061814_100%)]"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-[#061814] to-transparent"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-[#061814] to-transparent"
              />
            </div>

            <div className="mt-4 flex items-center justify-center gap-4 font-mono text-[11px] uppercase tracking-[0.14em] text-[#ECEFED]/50">
              <span>Human Intent</span>
              <span className="h-px w-8 bg-[#34D399]/60" aria-hidden="true" />
              <span className="text-[#34D399]">Digital Voice</span>
            </div>
          </div>

          {/* Right: Editorial Copy & 3-Stage Bridge */}
          <div className="lg:col-span-6">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#34D399]/30 bg-[#34D399]/10 px-3.5 py-1 font-sans text-xs font-semibold uppercase tracking-[0.16em] text-[#34D399]">
              Phrasal &amp; Verbal Bridge
            </span>

            <h2
              id="handshake-bridge-heading"
              className="mt-4 font-display text-3xl font-extrabold leading-[1.12] tracking-tight text-[#ECEFED] sm:text-4xl lg:text-[2.75rem]"
            >
              Where human intent meets a{" "}
              <span className="text-[#34D399]">spoken voice.</span>
            </h2>

            <p className="mt-4 max-w-xl font-sans text-base leading-relaxed text-[#ECEFED]/74 sm:text-lg">
              TapTalk isn&apos;t just a grid of buttons — it&apos;s a steady
              handshake between the person using it and the world around them,
              turning quiet selections into clear phrasal and verbal speech.
            </p>

            {/* 3-stage vertical timeline */}
            <ol className="mt-8 space-y-4">
              {BRIDGE_STAGES.map((stage) => {
                const Icon = stage.icon;
                return (
                  <li
                    key={stage.step}
                    className="group flex items-start gap-4 rounded-2xl border border-[#ECEFED]/12 bg-[#ECEFED]/[0.025] p-4 transition-colors hover:border-[#34D399]/40 hover:bg-[#34D399]/[0.05]"
                  >
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#34D399]/30 bg-[#34D399]/10 text-[#34D399]">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2.5">
                        <span className="font-mono text-xs font-bold tracking-[0.12em] text-[#34D399]">
                          {stage.step}
                        </span>
                        <h3 className="font-display text-lg font-bold text-[#ECEFED]">
                          {stage.title}
                        </h3>
                      </div>
                      <p className="mt-1 font-sans text-sm leading-relaxed text-[#ECEFED]/68">
                        {stage.description}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>

            {/* CTA */}
            <div className="mt-9 flex flex-wrap items-center gap-4">
              <Link
                href="/board"
                className="inline-flex items-center gap-2.5 rounded-full bg-[#34D399] px-6 py-3.5 font-sans text-sm font-bold text-[#061814] shadow-[0_0_26px_rgba(52,211,153,0.28)] transition hover:brightness-105 active:scale-[0.98]"
              >
                Open Communicator
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <span className="font-sans text-xs text-[#ECEFED]/50">
                Works offline · English, తెలుగు &amp; हिन्दी
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

import Link from "next/link";
import { ArrowRight, BrainCircuit, Eye, Volume2 } from "lucide-react";

const BRIDGE_STAGES = [
  {
    step: "01",
    title: "Eye Contact & Visual Blink Input",
    description:
      "Every sustained glance, eye-contact lock, and intentional blink registers cleanly as communicative intent — zero touch or physical strain required.",
    icon: Eye,
  },
  {
    step: "02",
    title: "Adaptive Phrasal Communication",
    description:
      "TapTalk dynamically adapts phrases to each user — learning personal routines, tone, urgency, and preferred languages across English, Telugu, and Hindi.",
    icon: BrainCircuit,
  },
  {
    step: "03",
    title: "Visual-to-Speech & Verbal Engine",
    description:
      "Our upcoming visual-to-speech and text-to-speech algorithm turns gaze selections directly into clear, natural, user-paced speech — even offline.",
    icon: Volume2,
  },
];

export function HandshakeBridge() {
  return (
    <section
      aria-labelledby="handshake-bridge-heading"
      className="relative overflow-x-clip bg-pine text-cloud"
    >
      {/* Smooth fade from #061814 into Smoke White (#ECEFED) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-b from-transparent via-[#061814]/55 to-[#ECEFED]"
      />

      {/* Full-bleed 2-col layout: handshake visual starts flush at left viewport edge (x=0) */}
      <div className="w-full py-20 pb-36 lg:py-28 lg:pb-44">
        <div className="grid w-full grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-0">
          {/* Left: Enlarged Seamless Halftone Handshake Diagram — flush to left edge */}
          <div className="relative lg:col-span-6">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-1/3 top-1/2 h-[380px] w-[480px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-mint/[0.08] blur-3xl"
            />
            <div className="relative w-full overflow-hidden bg-pine">
              <img
                src="/handshake-bridge.png"
                alt="Human hand meeting digital wireframe hand"
                className="block h-auto w-full select-none mix-blend-screen opacity-95 lg:origin-left lg:scale-[1.03]"
              />
              {/* Soft right/top/bottom vignette leaving left edge flush & full-bleed */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 right-0 w-24 bg-gradient-to-l from-pine to-transparent"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-pine to-transparent"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-pine to-transparent"
              />
            </div>

            <div className="mt-4 flex items-center justify-center gap-4 px-5 font-mono text-[11px] uppercase tracking-[0.16em] text-cloud/55 lg:justify-start lg:pl-12">
              <span>Eye &amp; Visual Intent</span>
              <span className="h-px w-10 bg-mint/60" aria-hidden="true" />
              <span className="text-mint">Adaptive Voice</span>
            </div>
          </div>

          {/* Right: Editorial Copy & Refined 3-Stage Bridge with comfortable max-w-xl padding */}
          <div className="px-5 sm:px-8 lg:col-span-6 lg:pl-12 lg:pr-12 xl:pl-16 xl:pr-20">
            <div className="max-w-xl">
              <span className="inline-flex items-center gap-2 font-display text-xs font-extrabold uppercase tracking-[0.2em] text-mint">
                Adaptive Phrasal &amp; Verbal Bridge
              </span>

              <h2
                id="handshake-bridge-heading"
                className="mt-3 font-display text-3xl font-extrabold leading-[1.1] tracking-tight text-cloud sm:text-4xl lg:text-[2.75rem]"
              >
                Where human intent meets a{" "}
                <span className="text-mint">spoken voice.</span>
              </h2>

              <p className="mt-4 text-base leading-relaxed text-cloud/78 sm:text-lg">
                TapTalk is built as a living conversation bridge — understanding
                eye contact, visual blink signals, and adaptive phrasing tailored
                to each individual user.
              </p>

              {/* Open horizontal hairline rows (no bulky card boxes) */}
              <ol className="mt-8 divide-y divide-cloud/15 border-y border-cloud/15">
                {BRIDGE_STAGES.map((stage) => {
                  const Icon = stage.icon;
                  return (
                    <li key={stage.step} className="flex items-start gap-4 py-5">
                      <span className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-pine-2 text-mint">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-baseline gap-2.5">
                          <span className="font-mono text-xs font-bold tracking-[0.14em] text-mint">
                            {stage.step}
                          </span>
                          <h3 className="font-display text-lg font-bold text-cloud">
                            {stage.title}
                          </h3>
                        </div>
                        <p className="mt-1 text-sm leading-relaxed text-cloud/72">
                          {stage.description}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ol>

              <div className="mt-9 flex flex-wrap items-center gap-4">
                <Link
                  href="/board"
                  className="inline-flex h-12 items-center gap-2.5 rounded-full bg-mint px-6 text-sm font-extrabold text-pine transition hover:brightness-105"
                >
                  <span>Open Communicator</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <span className="text-xs font-medium text-cloud/55">
                  Offline-first · Expert Systems hook ready
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

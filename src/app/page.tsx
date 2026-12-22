import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { Navbar } from "@/components/home/Navbar";
import { HeroPlayground } from "@/components/home/HeroPlayground";
import { EyeGazeChannel } from "@/components/home/EyeGazeChannel";
import { HandshakeBridge } from "@/components/home/HandshakeBridge";
import { EmergencyAlertSection } from "@/components/home/EmergencyAlertSection";
import { PricingSection } from "@/components/home/PricingSection";
import { TapTalkLogo } from "@/components/TapTalkLogo";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-cloud text-pine">
      <Navbar />

      <main>
        {/* 1. Unified Deep Pine (#061814) Full-Viewport Hero — fades smoothly into Smoke White */}
        <section className="bg-pine-grid relative flex min-h-screen w-full items-center bg-pine pt-24 pb-24 text-cloud">
          <div className="mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-10 px-6 sm:px-10 lg:grid-cols-12 lg:gap-8 lg:px-8">
            {/* Left Copy Column */}
            <div className="flex flex-col justify-between lg:col-span-6">
              <div className="max-w-xl space-y-6">
                <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-mint/40 bg-cloud/10 px-3.5 py-1.5">
                  <span className="h-2 w-2 rounded-full bg-mint" />
                  <span className="font-display text-[10px] font-bold uppercase tracking-[0.18em] text-mint">
                    PS-HEALTH-04 • WHO ATA Aligned
                  </span>
                </div>

                <h1 className="font-display text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl xl:text-[54px]">
                  Every voice deserves{" "}
                  <span className="text-mint">zero barriers.</span>
                </h1>

                <p className="text-base leading-relaxed text-cloud/85 sm:text-lg">
                  TapTalk is an affordable, offline-first assistive
                  communication (AAC) platform built for people with speech
                  disabilities, caregivers, and speech clinics — turning any
                  everyday device into a personal voice.
                </p>

                <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:flex-wrap sm:items-center">
                  <Link
                    href="/board"
                    className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-mint px-6 text-sm font-extrabold text-pine transition hover:bg-mint-hover sm:w-auto"
                  >
                    <span>Launch Communicator</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <a
                    href="#eye-gaze"
                    className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl border-2 border-cloud/30 bg-transparent px-5 text-sm font-bold text-cloud transition hover:border-mint hover:text-mint sm:w-auto"
                  >
                    <span>See Eye-Gaze Demo</span>
                  </a>
                </div>
              </div>

              {/* Acoustic Proof Bar */}
              <div className="mt-12 grid max-w-xl grid-cols-2 gap-4 border-t border-cloud/15 pt-7 sm:grid-cols-4">
                {[
                  { value: "₹0", label: "Free Core" },
                  { value: "100%", label: "Offline Ready" },
                  { value: "3", label: "Languages" },
                  { value: "<100ms", label: "Local Speech" },
                ].map((stat) => (
                  <div key={stat.label} className="min-w-0">
                    <p className="font-display text-2xl font-extrabold text-mint">
                      {stat.value}
                    </p>
                    <p className="text-xs font-semibold text-cloud/75">
                      {stat.label}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Right Live 3D Particle Sphere Column */}
            <div className="flex items-center justify-center lg:col-span-6">
              <HeroPlayground />
            </div>
          </div>

          {/* Smooth vertical fade into Smoke White (#ECEFED) — ZERO hard border line! */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-b from-transparent via-[#061814]/45 to-[#ECEFED]"
          />
        </section>

        {/* 2. Smoke White — Open Surface Eye-Contact & Blink Communication Grid */}
        <EyeGazeChannel />

        {/* 3. Deep Pine — Enlarged Handshake Bridge & Adaptive Phrasal Communication */}
        <HandshakeBridge />

        {/* 4. Smoke White — Home-Radius Emergency Alert Network (replaces old Bento) */}
        <EmergencyAlertSection />

        {/* 5. Smoke White — SaaS Pricing */}
        <div className="border-t border-pine/10 bg-cloud">
          <PricingSection />
        </div>

        {/* 6. Deep Pine — Final CTA */}
        <section className="bg-cloud pb-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="bg-pine-grid rounded-[32px] bg-pine px-6 py-14 text-center text-cloud shadow-[0_14px_0_0_#34D399] sm:px-12 sm:py-16">
              <p className="font-display text-xs font-bold uppercase tracking-[0.22em] text-mint">
                Ready To Demo Live
              </p>
              <h2 className="mx-auto mt-3 max-w-2xl font-display text-3xl font-extrabold tracking-tight sm:text-5xl">
                Give every thought a voice.
              </h2>
              <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-cloud/80 sm:text-base">
                Open the full-screen TapTalk communicator right now — switch
                languages, test auto-scan, adjust speech pacing, and turn off
                Wi-Fi to see offline mode in action.
              </p>
              <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                <Link
                  href="/board"
                  className="inline-flex h-12 items-center gap-2 rounded-xl bg-mint px-7 text-sm font-extrabold text-pine transition hover:bg-mint-hover"
                >
                  <span>Open Full Communicator</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <a
                  href="https://github.com/Aman-2712/TapTalk"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-12 items-center gap-2 rounded-xl border-2 border-cloud/30 px-6 text-sm font-bold text-cloud transition hover:border-mint hover:text-mint"
                >
                  <span>View GitHub Repo</span>
                  <ArrowUpRight className="h-4 w-4" />
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Editorial Footer */}
      <footer className="border-t border-cloud/15 bg-pine text-cloud">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center lg:px-8">
          <div className="space-y-2">
            <TapTalkLogo inverted showTagline />
            <p className="text-xs text-cloud/70">
              PS-HEALTH-04 • Affordable Assistive Communication Tool for Speech
              Disabilities
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-xs font-semibold text-cloud/80">
            <Link href="/board" className="transition hover:text-mint">
              Board
            </Link>
            <Link href="/studio" className="transition hover:text-mint">
              Studio
            </Link>
            <Link href="/accessibility" className="transition hover:text-mint">
              Accessibility
            </Link>
            <Link href="/analytics" className="transition hover:text-mint">
              Analytics
            </Link>
            <Link href="/pricing" className="transition hover:text-mint">
              Pricing
            </Link>
            <a
              href="https://www.who.int/tools/ata-toolkit"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 transition hover:text-mint"
            >
              <span>WHO ATA Toolkit</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  ShieldCheck,
  Sparkles,
  WifiOff,
  XCircle,
} from "lucide-react";
import { Navbar } from "@/components/home/Navbar";
import { HeroPlayground } from "@/components/home/HeroPlayground";
import { BentoShowcase } from "@/components/home/BentoShowcase";
import { PricingSection } from "@/components/home/PricingSection";
import { TapTalkLogo } from "@/components/TapTalkLogo";

const TICKER_ITEMS = [
  "OFFLINE-FIRST PWA",
  "PIN-LOCKED CAREGIVER STUDIO",
  "SINGLE-SWITCH AUTO-SCAN",
  "USER-CONTROLLED SPEECH PACING",
  "MULTILINGUAL EN · తెలుగు · हिन्दी",
  "CUSTOM PHOTO & VOICE CARDS",
  "WHO ATA TOOLKIT ALIGNED",
  "QR BOARD SHARING",
];

const WORKFLOW_STEPS = [
  {
    num: "01",
    title: "Personalize",
    desc: "Caregivers or therapists tailor symbols, real family photos, everyday phrases, and grid density in minutes — then lock editing with a PIN.",
  },
  {
    num: "02",
    title: "Communicate Offline",
    desc: "Runs on any budget phone, tablet, or browser with zero internet via IndexedDB + Service Workers. Tap, dwell, or auto-scan to speak instantly.",
  },
  {
    num: "03",
    title: "Measure & Adapt",
    desc: "Review taps-to-message, top daily needs, and speech pacing progress aligned with the WHO Assistive Technology Assessment toolkit.",
  },
];

const LEGACY_ISSUES = [
  "Costs ₹20,000–₹26,000+ ($250–$300) upfront",
  "Locked to expensive iOS tablets only",
  "Predominantly English & Western-centric symbols",
  "Zero therapist console or WHO ATA evaluation logs",
];

const TAPTALK_ADVANTAGES = [
  "Free offline core forever; Family Pro at ₹149/mo",
  "Runs smoothly on any ₹6,000 Android phone or browser",
  "Built for English, Telugu, Hindi & custom home photos",
  "Clinic dashboard + taps-to-express usability tracking",
];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-cloud text-pine">
      <Navbar />

      <main>
        {/* 1. Signature 45/45/10 Asymmetric Split Hero */}
        <section className="relative w-full border-b-2 border-pine">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Left Deep Pine Sanctuary Panel */}
            <div className="bg-pine-grid relative flex flex-col justify-between bg-pine px-6 py-14 text-cloud sm:px-10 lg:col-span-6 lg:px-14 lg:py-20 xl:px-20">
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
                    href="#studio"
                    className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl border-2 border-cloud/30 bg-transparent px-5 text-sm font-bold text-cloud transition hover:border-mint hover:text-mint sm:w-auto"
                  >
                    <span>Explore Modules</span>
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

            {/* Right Cloud White Live Interactive Playground Panel */}
            <div className="bg-cloud-grid flex items-center justify-center bg-cloud px-4 py-12 sm:px-8 lg:col-span-6 lg:px-10 lg:py-16">
              <HeroPlayground />
            </div>
          </div>
        </section>

        {/* 2. Continuous Capability Ticker */}
        <div
          className="overflow-hidden border-b border-cloud/15 bg-pine py-3.5 text-cloud"
          aria-hidden="true"
        >
          <div className="animate-marquee flex w-max items-center gap-8 whitespace-nowrap">
            {[...TICKER_ITEMS, ...TICKER_ITEMS].map((item, idx) => (
              <span
                key={`${item}-${idx}`}
                className="inline-flex items-center gap-8 font-display text-[11px] font-bold uppercase tracking-[0.2em] text-cloud/90"
              >
                <span>{item}</span>
                <span className="h-1.5 w-1.5 rounded-full bg-mint" />
              </span>
            ))}
          </div>
        </div>

        {/* 3. Why TapTalk — The Affordability & Access Gap */}
        <section
          id="why"
          className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8"
        >
          <div className="mb-12 max-w-2xl space-y-3">
            <p className="font-display text-xs font-bold uppercase tracking-[0.2em] text-pine/65">
              Why TapTalk Exists
            </p>
            <h2 className="font-display text-3xl font-extrabold tracking-tight text-pine sm:text-4xl">
              Great communication tools shouldn&apos;t cost a fortune.
            </h2>
            <p className="text-sm leading-relaxed text-pine/75 sm:text-base">
              Families and special-education schools across India are priced out
              of legacy AAC software. TapTalk flips the cost curve by running
              offline-first on hardware people already own.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Legacy Card (Cloud White, muted warning tone using Pine) */}
            <div className="flex flex-col justify-between rounded-[28px] border-2 border-cloud-border bg-cloud-card p-7 sm:p-8">
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-display text-xs font-bold uppercase tracking-widest text-pine/60">
                    Legacy AAC Apps
                  </span>
                  <span className="rounded-full border border-cloud-border bg-cloud px-3 py-1 font-display text-xs font-bold text-pine">
                    ₹20,000+ Upfront
                  </span>
                </div>

                {/* Visual Cost Bar */}
                <div className="space-y-1.5">
                  <div className="h-3 w-full overflow-hidden rounded-full bg-cloud">
                    <div className="h-full w-full rounded-full bg-pine/30" />
                  </div>
                  <p className="text-xs font-semibold text-pine/65">
                    High hardware + license barrier for families &amp; rural clinics
                  </p>
                </div>

                <ul className="space-y-3 pt-2">
                  {LEGACY_ISSUES.map((issue) => (
                    <li
                      key={issue}
                      className="flex items-start gap-2.5 text-sm font-medium text-pine/80"
                    >
                      <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-pine/45" />
                      <span>{issue}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* TapTalk Card (Deep Pine + Mint energy) */}
            <div className="bg-pine-grid flex flex-col justify-between rounded-[28px] bg-pine p-7 text-cloud shadow-[0_12px_0_0_#34D399] sm:p-8">
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-widest text-mint">
                    <Sparkles className="h-3.5 w-3.5" />
                    TapTalk SaaS
                  </span>
                  <span className="rounded-full bg-mint px-3 py-1 font-display text-xs font-extrabold text-pine">
                    ₹0 Free Core
                  </span>
                </div>

                {/* Visual Cost Bar */}
                <div className="space-y-1.5">
                  <div className="h-3 w-full overflow-hidden rounded-full bg-cloud/15">
                    <div className="h-full w-[12%] rounded-full bg-mint" />
                  </div>
                  <p className="text-xs font-semibold text-mint">
                    ~95% more affordable with offline-first cross-platform PWA
                  </p>
                </div>

                <ul className="space-y-3 pt-2">
                  {TAPTALK_ADVANTAGES.map((adv) => (
                    <li
                      key={adv}
                      className="flex items-start gap-2.5 text-sm font-semibold text-cloud"
                    >
                      <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-mint" />
                      <span>{adv}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* 4. Interactive 4-Portal Bento Showcase */}
        <BentoShowcase />

        {/* 5. How It Works (Deep Pine Band) */}
        <section
          id="workflow"
          className="bg-pine-grid border-y-2 border-cloud/15 bg-pine py-20 text-cloud"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mb-12 flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <div className="max-w-xl space-y-3">
                <p className="font-display text-xs font-bold uppercase tracking-[0.2em] text-mint">
                  How It Works
                </p>
                <h2 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
                  From first setup to confident daily speech in three steps.
                </h2>
              </div>
              <div className="flex flex-wrap gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-cloud/15 bg-cloud/10 px-3.5 py-2 text-xs font-bold text-cloud">
                  <WifiOff className="h-3.5 w-3.5 text-mint" /> Zero Wi-Fi Needed
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-cloud/15 bg-cloud/10 px-3.5 py-2 text-xs font-bold text-cloud">
                  <ShieldCheck className="h-3.5 w-3.5 text-mint" /> Local Data Privacy
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {WORKFLOW_STEPS.map((step) => (
                <div
                  key={step.num}
                  className="flex flex-col justify-between rounded-[24px] border border-cloud/15 bg-cloud/5 p-6 sm:p-7"
                >
                  <div className="space-y-4">
                    <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-mint font-display text-base font-extrabold text-pine">
                      {step.num}
                    </span>
                    <h3 className="font-display text-xl font-bold text-cloud">
                      {step.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-cloud/80">
                      {step.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 6. SaaS Pricing */}
        <PricingSection />

        {/* 7. Final Emotional CTA */}
        <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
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

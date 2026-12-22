import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";

function TapeTab() {
  return (
    <div
      aria-hidden="true"
      className="mx-auto -mt-6 mb-3 h-5 w-16 rounded-sm border border-[#1E4D40]/60 shadow-sm"
      style={{
        backgroundImage:
          "repeating-linear-gradient(135deg, #1b4d3e 0px, #1b4d3e 5px, #0b2821 5px, #0b2821 10px)",
      }}
    />
  );
}

function CornerFold() {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute bottom-0 right-0 h-5 w-5 bg-gradient-to-tl from-[#061814]/25 via-[#cfd8d5] to-transparent"
      style={{ clipPath: "polygon(100% 0, 0 100%, 100% 100%)" }}
    />
  );
}

export function BlinkArchitectureSection() {
  return (
    <section
      id="blink-engine"
      aria-labelledby="blink-engine-heading"
      className="bg-pine-grid relative overflow-hidden bg-[#061814] py-20 text-[#ECEFED] sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-6 sm:px-10 lg:px-8">
        {/* Top Row: Editorial Intro Left + Card 1 Right (matching AEI reference layout) */}
        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <h2
              id="blink-engine-heading"
              className="font-display text-4xl font-extrabold tracking-tight text-[#ECEFED] sm:text-5xl"
            >
              Explore BLINK
            </h2>
            <p className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-[#34D399]">
              Adaptive Assistive Intelligence
            </p>
            <p className="max-w-md text-sm leading-relaxed text-[#ECEFED]/75 sm:text-base">
              BLINK is the personal adaptation engine inside TapTalk. During
              calibration it learns the user&apos;s own eye openness, squint
              pattern, or head pose automatically — zero manual complexity.
            </p>
            <p className="text-sm font-bold text-[#ECEFED]">
              Not sure how it adapts?{" "}
              <Link
                href="/eye-gaze/calibrate"
                className="text-[#34D399] underline underline-offset-4 hover:brightness-110"
              >
                BLINK trains to you.
              </Link>
            </p>
          </div>

          {/* Card 1: What Is Needed (Pinned Taped Card) */}
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start lg:col-span-7">
            <div className="relative w-full max-w-sm rotate-[1.2deg] rounded-xl bg-[#F4F6F5] p-6 text-[#061814] shadow-2xl transition hover:rotate-0">
              <TapeTab />
              <div className="flex items-center justify-between font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#11362c]/70">
                <span>◎ Auto-Calibration</span>
                <span className="text-[#0b2821]">✓ Verified</span>
              </div>
              <p className="mt-3 font-display text-lg font-extrabold leading-snug text-[#061814]">
                &ldquo;Which eye or movement works best for this user?&rdquo;
              </p>
              <ul className="mt-4 space-y-2 border-t border-[#061814]/10 pt-3 text-xs font-semibold text-[#11362c]">
                <li className="flex items-center gap-2">
                  <Check className="h-3.5 w-3.5 text-[#1b4d3e]" />
                  <span>Single-eye &amp; squint auto-detected</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="h-3.5 w-3.5 text-[#1b4d3e]" />
                  <span>Dual-squint → Head-pose steering</span>
                </li>
              </ul>
              <CornerFold />
            </div>

            <p className="max-w-[200px] pt-4 text-xs leading-relaxed text-[#ECEFED]/65">
              BLINK checks eye openness early during calibration and selects the
              safest tracking channel automatically.
            </p>
          </div>
        </div>

        {/* Middle Row: Card 2 (Left) + Centered BLINK Core + Card 3 (Right) */}
        <div className="mt-14 grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          {/* Card 2: Real-Time Smoothing */}
          <div className="space-y-3 lg:col-span-4">
            <div className="relative rotate-[-1.4deg] rounded-xl bg-[#F4F6F5] p-6 text-[#061814] shadow-2xl transition hover:rotate-0">
              <TapeTab />
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#11362c]/70">
                ✦ Signal Stability
              </p>
              <p className="mt-3 font-display text-lg font-extrabold leading-snug text-[#061814]">
                &ldquo;How do we stop webcam jitter on normal laptops?&rdquo;
              </p>
              <div className="mt-4 space-y-1.5 border-t border-[#061814]/10 pt-3 text-[11px]">
                <div className="flex justify-between gap-2">
                  <span className="font-bold text-[#11362c]/65">FILTER:</span>
                  <span className="font-extrabold text-[#061814]">
                    5-Frame Median + One-Euro
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="font-bold text-[#11362c]/65">CALIBRATION:</span>
                  <span className="font-extrabold text-[#061814]">
                    Mean-Centered Ridge Fit
                  </span>
                </div>
              </div>
              <CornerFold />
            </div>
            <p className="text-xs text-[#ECEFED]/65">
              Smooth RealEye-grade cursor lock —{" "}
              <span className="font-bold text-[#ECEFED] underline underline-offset-4">
                zero cloud video upload
              </span>
              .
            </p>
          </div>

          {/* Center BLINK Emblem */}
          <div className="flex flex-col items-center justify-center py-4 text-center lg:col-span-4">
            <p className="font-display text-5xl font-black tracking-[0.18em] text-[#ECEFED] sm:text-6xl">
              BLINK
            </p>
            <p className="mt-2 font-mono text-[11px] font-bold uppercase tracking-[0.22em] text-[#ECEFED]/70">
              Adaptive Assistive Engine
            </p>
            <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-[#1E4D40] bg-[#0B2821] px-4 py-1.5 text-xs font-semibold text-[#ECEFED]/80">
              <span className="h-2 w-2 rounded-full bg-[#34D399]" />
              <span>Adapting eye, blink &amp; alerts live</span>
            </div>
          </div>

          {/* Card 3: Expert Systems + Multilingual */}
          <div className="space-y-3 lg:col-span-4">
            <div className="relative rotate-[1.4deg] rounded-xl bg-[#F4F6F5] p-6 text-[#061814] shadow-2xl transition hover:rotate-0">
              <TapeTab />
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#11362c]/70">
                ↗ Expert Systems Sync
              </p>
              <p className="mt-3 font-display text-lg font-extrabold leading-snug text-[#061814]">
                &ldquo;Speak needs in English, Telugu &amp; Hindi offline or via
                FastAPI.&rdquo;
              </p>
              <p className="mt-3 text-xs leading-relaxed text-[#11362c]/80">
                Backed by ES-01 Vision, ES-02 Multilingual ILR &amp; Safety
                Verification — plus custom user-added emotion tiles.
              </p>
              <p className="mt-3 border-t border-[#061814]/10 pt-2.5 font-mono text-[10px] font-extrabold uppercase tracking-wider text-[#0b2821]">
                ✓ Local IndexedDB + FastAPI Ready
              </p>
              <CornerFold />
            </div>
            <p className="text-xs text-[#ECEFED]/65">
              Works offline everywhere with{" "}
              <span className="font-bold text-[#ECEFED] underline underline-offset-4">
                adaptive user vocabulary
              </span>
              .
            </p>
          </div>
        </div>

        {/* Bottom Centered Card 4: Continuous Alert Loop */}
        <div className="mt-14 flex flex-col items-center">
          <div className="relative w-full max-w-md rounded-xl bg-[#F4F6F5] p-6 text-[#061814] shadow-2xl">
            <TapeTab />
            <div className="flex items-center justify-between font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#11362c]/70">
              <span>Continuous Alert Loop</span>
              <span className="text-[#1b4d3e]">5s / 10s Siren</span>
            </div>
            <p className="mt-3 font-display text-lg font-extrabold leading-snug text-[#061814]">
              &ldquo;Look at a need, blink once — ring 4–6 caregivers until
              Shake-to-Stop.&rdquo;
            </p>
            <div className="mt-4 flex items-center justify-between border-t border-[#061814]/10 pt-3">
              <span className="text-xs font-bold text-[#11362c]/75">
                Dedicated siren + OS popup banner
              </span>
              <Link
                href="/register"
                className="inline-flex items-center gap-1 rounded-lg bg-[#061814] px-3 py-1.5 text-xs font-extrabold text-[#34D399] transition hover:bg-[#11362c]"
              >
                <span>Start Free</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <CornerFold />
          </div>
        </div>
      </div>
    </section>
  );
}

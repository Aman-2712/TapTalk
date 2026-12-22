"use client";

import Link from "next/link";
import { ArrowRight, Check, ShieldCheck, Sparkles, Zap } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

interface FeatureGroup {
  category: "Core AAC" | "Personalization" | "Alerts & Safety" | "Clinic Analytics";
  items: string[];
}

interface Plan {
  id: string;
  bestFor: string;
  name: string;
  tagline: string;
  monthly: number;
  annual: number;
  annualSavings: number;
  featured: boolean;
  badge?: string;
  cta: string;
  href: string;
  groups: FeatureGroup[];
}

const PLANS: Plan[] = [
  {
    id: "individual",
    bestFor: "Best for independent users",
    name: "Individual",
    tagline:
      "Forever-free offline AAC core so essential speech never depends on a subscription.",
    monthly: 0,
    annual: 0,
    annualSavings: 0,
    featured: false,
    cta: "Start Free Forever",
    href: "/board",
    groups: [
      {
        category: "Core AAC",
        items: [
          "100% offline-first symbol board & sentence strip",
          "Local Web Speech engine (<100ms response)",
          "Single-switch & auto-scanning support",
        ],
      },
      {
        category: "Alerts & Safety",
        items: [
          "Quick emergency bar + offline alert chime",
          "PIN lock & high-contrast AAA visual mode",
        ],
      },
    ],
  },
  {
    id: "family",
    bestFor: "Best for families & caregivers",
    name: "Family Pro",
    tagline:
      "Personalized multi-device communication with automated home-radius alerts and custom cards.",
    monthly: 149,
    annual: 119,
    annualSavings: 360,
    featured: true,
    badge: "Most Popular",
    cta: "Start Family Pro",
    href: "/register",
    groups: [
      {
        category: "Core AAC",
        items: [
          "Everything in Individual Free forever",
          "Multi-language packs (EN · తెలుగు · हिन्दी)",
        ],
      },
      {
        category: "Personalization",
        items: [
          "Unlimited custom photo & familiar voice cards",
          "QR code board backup & instant cloud sync",
        ],
      },
      {
        category: "Alerts & Safety",
        items: [
          "6-contact proximity alert escalation network",
          "Dedicated caregiver chime & response tracking",
        ],
      },
    ],
  },
  {
    id: "clinic",
    bestFor: "Best for clinics & special-ed",
    name: "Clinic & School",
    tagline:
      "Multi-patient SaaS command center built for SLPs, rehabilitation wards, and schools.",
    monthly: 1999,
    annual: 1599,
    annualSavings: 4800,
    featured: false,
    cta: "Launch Clinic Console",
    href: "/register",
    groups: [
      {
        category: "Personalization",
        items: [
          "Manage up to 50 learner & patient profiles",
          "Remote vocabulary board deployment",
        ],
      },
      {
        category: "Clinic Analytics",
        items: [
          "Usage analytics & taps-to-message logs",
          "WHO ATA Toolkit evaluation reports (PDF)",
          "Team caregiver permissions & onboarding",
        ],
      },
    ],
  },
];

export function PricingSection() {
  const [billing, setBilling] = useState<"monthly" | "annual">("annual");

  return (
    <section
      id="pricing"
      aria-labelledby="pricing-heading"
      className="relative overflow-x-clip bg-[#ECEFED] py-20 text-[#061814] sm:py-24 lg:py-28"
    >
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        {/* Header Row */}
        <div className="mb-10 flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-end">
          <div className="max-w-2xl space-y-3.5">
            <p className="inline-flex items-center gap-2 font-display text-xs font-extrabold uppercase tracking-[0.2em] text-[#1b4d3e]">
              <Sparkles className="h-3.5 w-3.5" />
              Transparent SaaS Pricing
            </p>
            <h2
              id="pricing-heading"
              className="font-display text-3xl font-extrabold leading-[1.08] tracking-tight text-[#061814] sm:text-4xl lg:text-[2.85rem]"
            >
              Built so cost never silences anyone.
            </h2>
            <p className="max-w-xl text-sm leading-relaxed text-[#061814]/72 sm:text-base">
              Start free offline with zero hardware lock-in, then scale seamlessly
              for your household or entire speech therapy practice.
            </p>
          </div>

          {/* Sleek Billing Toggle */}
          <div className="flex flex-col items-start gap-2 lg:items-end">
            <div
              className="inline-flex items-center rounded-full border border-[#061814]/15 bg-[#f2f4f3] p-1 shadow-xs"
              role="group"
              aria-label="Billing cycle"
            >
              <button
                type="button"
                onClick={() => setBilling("monthly")}
                className={cn(
                  "min-h-[38px] rounded-full px-5 text-xs font-extrabold transition cursor-pointer",
                  billing === "monthly"
                    ? "bg-[#061814] text-[#ECEFED] shadow-sm"
                    : "text-[#061814]/70 hover:text-[#061814]"
                )}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setBilling("annual")}
                className={cn(
                  "inline-flex min-h-[38px] items-center gap-2 rounded-full px-5 text-xs font-extrabold transition cursor-pointer",
                  billing === "annual"
                    ? "bg-[#061814] text-[#ECEFED] shadow-sm"
                    : "text-[#061814]/70 hover:text-[#061814]"
                )}
              >
                <span>Annual</span>
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-[10px] font-extrabold",
                    billing === "annual"
                      ? "bg-[#34D399] text-[#061814]"
                      : "bg-[#1b4d3e]/12 text-[#1b4d3e]"
                  )}
                >
                  Save 20%
                </span>
              </button>
            </div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#1b4d3e]">
              {billing === "annual"
                ? "Annual billing applied — 20% savings unlocked"
                : "Switch to annual to save up to ₹4,800/yr"}
            </p>
          </div>
        </div>

        {/* Value Comparison Strip */}
        <div className="mb-10 flex flex-col justify-between gap-4 rounded-2xl border border-[#1b4d3e]/20 bg-[#0b2821] px-6 py-4 text-[#ECEFED] sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#11362c] text-[#34D399]">
              <Zap className="h-4 w-4" />
            </span>
            <div>
              <p className="text-xs font-extrabold tracking-wide text-[#ECEFED] sm:text-sm">
                TapTalk vs ₹20,000+ legacy iPad AAC apps
              </p>
              <p className="text-[11px] text-[#ECEFED]/65 sm:text-xs">
                Runs on any existing phone, tablet, or browser — no proprietary hardware required.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-5 font-mono text-[11px] font-bold">
            <div className="text-right">
              <span className="block text-[9px] uppercase tracking-wider text-[#ECEFED]/50">
                Legacy AAC
              </span>
              <span className="text-[#ECEFED]/55 line-through">₹20,000+</span>
            </div>
            <div className="h-7 w-px bg-[#ECEFED]/15" />
            <div className="text-right">
              <span className="block text-[9px] uppercase tracking-wider text-[#34D399]">
                TapTalk Core
              </span>
              <span className="text-sm text-[#34D399]">₹0 Forever</span>
            </div>
          </div>
        </div>

        {/* Pricing Tier Grid */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3 lg:items-stretch">
          {PLANS.map((plan) => {
            const price = billing === "monthly" ? plan.monthly : plan.annual;
            const showSavings = billing === "annual" && plan.annualSavings > 0;

            return (
              <div
                key={plan.id}
                className={cn(
                  "group relative flex flex-col justify-between rounded-[24px] p-7 transition-all duration-300 hover:-translate-y-1",
                  plan.featured
                    ? "bg-[#061814] text-[#ECEFED] ring-1 ring-[#34D399]/45 shadow-[0_24px_60px_rgba(6,24,20,0.28)] hover:shadow-[0_32px_70px_rgba(6,24,20,0.36)]"
                    : "border border-[#061814]/12 bg-[#f2f4f3] text-[#061814] shadow-[0_8px_30px_rgba(6,24,20,0.05)] hover:border-[#1b4d3e]/35 hover:shadow-[0_22px_52px_rgba(6,24,20,0.12)]"
                )}
              >
                {/* Top glow accent strictly for featured card */}
                {plan.featured && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-[#34D399] to-transparent"
                  />
                )}

                <div>
                  {/* Eyebrow + Popular Badge */}
                  <div className="mb-4 flex items-center justify-between gap-2">
                    <span
                      className={cn(
                        "font-mono text-[10px] font-bold uppercase tracking-[0.16em]",
                        plan.featured ? "text-[#34D399]" : "text-[#1b4d3e]"
                      )}
                    >
                      {plan.bestFor}
                    </span>
                    {plan.badge && (
                      <span className="rounded-full bg-[#34D399] px-2.5 py-0.5 font-display text-[10px] font-extrabold uppercase tracking-wider text-[#061814]">
                        {plan.badge}
                      </span>
                    )}
                  </div>

                  {/* Name & Tagline */}
                  <h3 className="font-display text-2xl font-extrabold tracking-tight">
                    {plan.name}
                  </h3>
                  <p
                    className={cn(
                      "mt-2 min-h-[40px] text-xs leading-relaxed sm:text-[13px]",
                      plan.featured ? "text-[#ECEFED]/72" : "text-[#061814]/68"
                    )}
                  >
                    {plan.tagline}
                  </p>

                  {/* Price Block */}
                  <div
                    className={cn(
                      "mt-6 border-y py-5",
                      plan.featured
                        ? "border-[#ECEFED]/12"
                        : "border-[#061814]/10"
                    )}
                  >
                    <div className="flex items-baseline gap-2">
                      <span className="font-display text-4xl font-extrabold tracking-tight sm:text-[2.65rem]">
                        ₹{price.toLocaleString("en-IN")}
                      </span>
                      <span
                        className={cn(
                          "text-xs font-semibold",
                          plan.featured
                            ? "text-[#ECEFED]/65"
                            : "text-[#061814]/58"
                        )}
                      >
                        {price === 0 ? "/ forever" : "/ month"}
                      </span>
                    </div>

                    <div className="mt-2 min-h-[20px]">
                      {showSavings ? (
                        <span
                          className={cn(
                            "inline-flex items-center rounded-md px-2 py-0.5 font-mono text-[10px] font-bold",
                            plan.featured
                              ? "bg-[#11362c] text-[#34D399]"
                              : "bg-[#1b4d3e]/10 text-[#1b4d3e]"
                          )}
                        >
                          Save ₹{plan.annualSavings.toLocaleString("en-IN")}/yr
                          billed annually
                        </span>
                      ) : plan.monthly > 0 ? (
                        <span
                          className={cn(
                            "font-mono text-[10px] font-semibold",
                            plan.featured
                              ? "text-[#ECEFED]/50"
                              : "text-[#061814]/50"
                          )}
                        >
                          Billed monthly · cancel anytime
                        </span>
                      ) : (
                        <span className="font-mono text-[10px] font-semibold text-[#1b4d3e]">
                          No credit card required
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Grouped Feature Lists */}
                  <div className="mt-6 space-y-5">
                    {plan.groups.map((group) => (
                      <div key={group.category} className="space-y-2.5">
                        <p
                          className={cn(
                            "font-mono text-[10px] font-bold uppercase tracking-[0.16em]",
                            plan.featured
                              ? "text-[#ECEFED]/48"
                              : "text-[#061814]/48"
                          )}
                        >
                          {group.category}
                        </p>
                        <ul className="space-y-2.5">
                          {group.items.map((item) => (
                            <li
                              key={item}
                              className="flex items-start gap-2.5 text-[13px] leading-snug"
                            >
                              <span
                                className={cn(
                                  "mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full",
                                  plan.featured
                                    ? "bg-[#1b4d3e] text-[#34D399]"
                                    : "bg-[#061814] text-[#34D399]"
                                )}
                              >
                                <Check className="h-2.5 w-2.5 stroke-[3]" />
                              </span>
                              <span
                                className={
                                  plan.featured
                                    ? "text-[#ECEFED]/88"
                                    : "text-[#061814]/82"
                                }
                              >
                                {item}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Action Button */}
                <Link
                  href={plan.href}
                  className={cn(
                    "mt-8 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl text-sm font-extrabold transition-all",
                    plan.featured
                      ? "bg-[#34D399] text-[#061814] shadow-[0_8px_24px_rgba(52,211,153,0.28)] hover:bg-[#4ade80]"
                      : "bg-[#061814] text-[#ECEFED] hover:bg-[#11362c]"
                  )}
                >
                  <span>{plan.cta}</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </Link>
              </div>
            );
          })}
        </div>

        {/* Subtle Trust Footer */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-medium text-[#061814]/60">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-[#1b4d3e]" />
            Offline speech stays free forever
          </span>
          <span className="hidden h-1 w-1 rounded-full bg-[#061814]/25 sm:inline-block" />
          <span>No vendor lock-in</span>
          <span className="hidden h-1 w-1 rounded-full bg-[#061814]/25 sm:inline-block" />
          <span>Export boards via QR anytime</span>
        </div>
      </div>
    </section>
  );
}

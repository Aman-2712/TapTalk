"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Check, ShieldCheck, Sparkles, Zap } from "lucide-react";
import { useTapTalkStore } from "@/store/useTapTalkStore";
import { cn } from "@/lib/utils";

interface FeatureGroup {
  category:
    | "Core AAC"
    | "Personalization"
    | "Alerts & Safety"
    | "Clinic Analytics";
  items: string[];
}

interface Plan {
  id: "individual" | "family" | "clinic";
  bestFor: string;
  name: string;
  tagline: string;
  monthly: number;
  annual: number;
  annualTotal: number;
  annualSavings: number;
  featured: boolean;
  badge?: string;
  cta: string;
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
    annualTotal: 0,
    annualSavings: 0,
    featured: false,
    cta: "Start Free Forever",
    groups: [
      {
        category: "Core AAC",
        items: [
          "100% offline-first symbol board & sentence strip",
          "Eye-contact & visual blink communication demo",
          "Local speech output with rate, pitch & volume pacing",
          "Direct tap, dwell hold & single-switch auto-scan",
        ],
      },
      {
        category: "Alerts & Safety",
        items: [
          "Quick emergency bar + offline alert chime",
          "PIN-locked Caregiver Studio & high-contrast AAA mode",
        ],
      },
    ],
  },
  {
    id: "family",
    bestFor: "Best for families & caregivers",
    name: "Family Pro",
    tagline:
      "Personalized multi-device communication with home-radius caregiver alerts and custom cards.",
    monthly: 150,
    annual: 120,
    annualTotal: 1440,
    annualSavings: 360,
    featured: true,
    badge: "Most Popular",
    cta: "Start Family Pro",
    groups: [
      {
        category: "Core AAC",
        items: [
          "Everything in Individual Free forever",
          "Adaptive phrasing in English, తెలుగు & हिन्दी",
        ],
      },
      {
        category: "Personalization",
        items: [
          "Unlimited custom photo & familiar phrase cards",
          "QR code board backup, JSON export & cloud sync",
        ],
      },
      {
        category: "Alerts & Safety",
        items: [
          "Up to 6 saved emergency contacts inside home radius",
          "Dedicated chime broadcast & nearest-caregiver status",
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
    monthly: 2000,
    annual: 1600,
    annualTotal: 19200,
    annualSavings: 4800,
    featured: false,
    cta: "Request Clinic Plan",
    groups: [
      {
        category: "Core AAC",
        items: ["Everything in Family Pro for every learner"],
      },
      {
        category: "Personalization",
        items: [
          "Manage up to 50 learner & patient profiles",
          "Remote vocabulary board deployment to devices",
        ],
      },
      {
        category: "Clinic Analytics",
        items: [
          "Taps-to-message & response-time usability logs",
          "WHO ATA Toolkit evaluation reports (CSV / PDF)",
          "Team caregiver roles, permissions & onboarding",
        ],
      },
    ],
  },
];

export function PricingSection({
  showCompareLink = true,
}: {
  showCompareLink?: boolean;
}) {
  const [billing, setBilling] = useState<"monthly" | "annual">("annual");
  const user = useTapTalkStore((s) => s.user);

  function getPlanHref(plan: Plan): string {
    if (user) {
      return plan.id === "clinic" ? "/pricing#pilot" : "/dashboard";
    }
    return plan.id === "clinic"
      ? "/pricing#pilot"
      : `/register?plan=${plan.id}&billing=${billing}`;
  }

  return (
    <section
      id="pricing"
      aria-labelledby="pricing-heading"
      className="relative overflow-x-clip bg-cloud py-20 text-pine sm:py-24 lg:py-28"
    >
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        {/* Header Row */}
        <div className="mb-10 flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-end">
          <div className="max-w-2xl space-y-3.5">
            <p className="inline-flex items-center gap-2 font-display text-xs font-extrabold uppercase tracking-[0.2em] text-pine-3">
              <Sparkles className="h-3.5 w-3.5" />
              Transparent SaaS Pricing
            </p>
            <h2
              id="pricing-heading"
              className="font-display text-3xl font-extrabold leading-[1.08] tracking-tight text-pine sm:text-4xl lg:text-[2.85rem]"
            >
              Built so cost never silences anyone.
            </h2>
            <p className="max-w-xl text-sm leading-relaxed text-pine/72 sm:text-base">
              Start free offline with zero hardware lock-in, then scale
              seamlessly for your household or entire speech therapy practice.
            </p>
          </div>

          {/* Sleek Billing Toggle */}
          <div className="flex flex-col items-start gap-2 lg:items-end">
            <div
              className="inline-flex items-center rounded-full border border-pine/15 bg-cloud-card p-1"
              role="group"
              aria-label="Billing cycle"
            >
              <button
                type="button"
                onClick={() => setBilling("monthly")}
                className={cn(
                  "min-h-[38px] rounded-full px-5 text-xs font-extrabold transition cursor-pointer",
                  billing === "monthly"
                    ? "bg-pine text-cloud"
                    : "text-pine/70 hover:text-pine"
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
                    ? "bg-pine text-cloud"
                    : "text-pine/70 hover:text-pine"
                )}
              >
                <span>Annual</span>
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-[10px] font-extrabold",
                    billing === "annual"
                      ? "bg-mint text-pine"
                      : "bg-pine-3/12 text-pine-3"
                  )}
                >
                  Save 20%
                </span>
              </button>
            </div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-pine-3">
              {billing === "annual"
                ? "Annual billing — save up to ₹4,800/yr"
                : "Monthly billing — switch to annual for 20% off"}
            </p>
          </div>
        </div>

        {/* Value Comparison Strip */}
        <div className="mb-10 flex flex-col justify-between gap-4 rounded-2xl bg-pine-1 px-6 py-4 text-cloud sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-pine-2 text-mint">
              <Zap className="h-4 w-4" />
            </span>
            <div>
              <p className="text-xs font-extrabold tracking-wide text-cloud sm:text-sm">
                TapTalk vs ₹20,000+ legacy iPad AAC apps
              </p>
              <p className="text-[11px] text-cloud/65 sm:text-xs">
                Runs on any existing phone, tablet, or browser — zero
                proprietary hardware required.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-5 font-mono text-[11px] font-bold">
            <div className="text-right">
              <span className="block text-[9px] uppercase tracking-wider text-cloud/50">
                Legacy AAC
              </span>
              <span className="text-cloud/55 line-through">₹20,000+</span>
            </div>
            <div className="h-7 w-px bg-cloud/15" />
            <div className="text-right">
              <span className="block text-[9px] uppercase tracking-wider text-mint">
                TapTalk Core
              </span>
              <span className="text-sm text-mint">₹0 Forever</span>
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
                    ? "bg-pine text-cloud ring-1 ring-mint/45 shadow-[0_24px_60px_rgba(6,24,20,0.28)]"
                    : "border border-pine/12 bg-cloud-card text-pine shadow-[0_8px_30px_rgba(6,24,20,0.05)] hover:border-pine-3/35 hover:shadow-[0_20px_48px_rgba(6,24,20,0.12)]"
                )}
              >
                {plan.featured && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-mint to-transparent"
                  />
                )}

                <div>
                  {/* Eyebrow + Popular Badge */}
                  <div className="mb-4 flex items-center justify-between gap-2">
                    <span
                      className={cn(
                        "font-mono text-[10px] font-bold uppercase tracking-[0.16em]",
                        plan.featured ? "text-mint" : "text-pine-3"
                      )}
                    >
                      {plan.bestFor}
                    </span>
                    {plan.badge && (
                      <span className="rounded-full bg-mint px-2.5 py-0.5 font-display text-[10px] font-extrabold uppercase tracking-wider text-pine">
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
                      plan.featured ? "text-cloud/72" : "text-pine/68"
                    )}
                  >
                    {plan.tagline}
                  </p>

                  {/* Price Block */}
                  <div
                    className={cn(
                      "mt-6 border-y py-5",
                      plan.featured ? "border-cloud/12" : "border-pine/10"
                    )}
                  >
                    <div className="flex flex-wrap items-baseline gap-2">
                      {showSavings && (
                        <span
                          className={cn(
                            "text-lg font-bold line-through",
                            plan.featured ? "text-cloud/40" : "text-pine/35"
                          )}
                        >
                          ₹{plan.monthly.toLocaleString("en-IN")}
                        </span>
                      )}
                      <span className="font-display text-4xl font-extrabold tracking-tight sm:text-[2.65rem]">
                        ₹{price.toLocaleString("en-IN")}
                      </span>
                      <span
                        className={cn(
                          "text-xs font-semibold",
                          plan.featured ? "text-cloud/65" : "text-pine/58"
                        )}
                      >
                        {price === 0 ? "/ forever" : "/ month"}
                      </span>
                    </div>

                    <div className="mt-2 min-h-[22px]">
                      {showSavings ? (
                        <span
                          className={cn(
                            "inline-flex flex-wrap items-center gap-1 rounded-md px-2 py-0.5 font-mono text-[10px] font-bold",
                            plan.featured
                              ? "bg-pine-2 text-mint"
                              : "bg-pine-3/10 text-pine-3"
                          )}
                        >
                          ₹{plan.annualTotal.toLocaleString("en-IN")} billed yearly · Save ₹
                          {plan.annualSavings.toLocaleString("en-IN")}/yr (20% off)
                        </span>
                      ) : plan.monthly > 0 ? (
                        <span
                          className={cn(
                            "font-mono text-[10px] font-semibold",
                            plan.featured ? "text-cloud/55" : "text-pine/55"
                          )}
                        >
                          ₹{(plan.monthly * 12).toLocaleString("en-IN")}/yr monthly · Save ₹
                          {plan.annualSavings.toLocaleString("en-IN")}/yr on Annual
                        </span>
                      ) : (
                        <span className="font-mono text-[10px] font-semibold text-pine-3">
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
                            plan.featured ? "text-cloud/50" : "text-pine/50"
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
                                    ? "bg-pine-3 text-mint"
                                    : "bg-pine text-mint"
                                )}
                              >
                                <Check className="h-2.5 w-2.5 stroke-[3]" />
                              </span>
                              <span
                                className={
                                  plan.featured
                                    ? "text-cloud/88"
                                    : "text-pine/82"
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
                  href={getPlanHref(plan)}
                  className={cn(
                    "mt-8 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl text-sm font-extrabold transition-all",
                    plan.featured
                      ? "bg-mint text-pine shadow-[0_8px_24px_rgba(52,211,153,0.28)] hover:brightness-105"
                      : "bg-pine text-cloud hover:bg-pine-2"
                  )}
                >
                  <span>{user && plan.id !== "clinic" ? "Open Dashboard" : plan.cta}</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </Link>
              </div>
            );
          })}
        </div>

        {/* Trust Footer + Compare Link */}
        <div className="mt-9 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-medium text-pine/65">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-pine-3" />
            Core offline speech stays free forever
          </span>
          <span className="hidden h-1 w-1 rounded-full bg-pine/25 sm:inline-block" />
          <span>No vendor lock-in</span>
          <span className="hidden h-1 w-1 rounded-full bg-pine/25 sm:inline-block" />
          <span>Export boards via QR anytime</span>
          {showCompareLink && (
            <>
              <span className="hidden h-1 w-1 rounded-full bg-pine/25 sm:inline-block" />
              <Link
                href="/pricing"
                className="inline-flex items-center gap-1 font-extrabold text-pine underline decoration-mint decoration-2 underline-offset-4 hover:text-pine-3"
              >
                Compare all features
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

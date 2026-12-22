"use client";

import Link from "next/link";
import { Check } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

const PLANS = [
  {
    name: "Individual",
    tagline: "Forever free offline core for independent everyday speech.",
    monthly: 0,
    annual: 0,
    featured: false,
    cta: "Start Free",
    href: "/board",
    features: [
      "100% offline-first AAC symbol board",
      "Sentence strip + quick emergency bar",
      "Local speech output & pacing controls",
      "PIN lock & high-contrast AAA mode",
      "Single-switch auto-scanning support",
    ],
  },
  {
    name: "Family Pro",
    tagline: "Personalized multi-device sync for households and caregivers.",
    monthly: 149,
    annual: 119,
    featured: true,
    badge: "Most Popular",
    cta: "Try Family Pro",
    href: "/board",
    features: [
      "Everything in Individual Free",
      "Unlimited custom photo & voice cards",
      "Multi-language packs (EN · తెలుగు · हिन्दी)",
      "QR code board backup & instant sharing",
      "Automatic cloud sync across devices",
    ],
  },
  {
    name: "Clinic & School",
    tagline: "Multi-patient SaaS console for SLPs, hospitals & special-ed.",
    monthly: 1999,
    annual: 1599,
    featured: false,
    cta: "Launch Console",
    href: "/board",
    features: [
      "Manage up to 50 learner/patient profiles",
      "Remote vocabulary board deployment",
      "Usage analytics & taps-to-message logs",
      "WHO ATA Toolkit evaluation reports (PDF)",
      "Team caregiver permissions & onboarding",
    ],
  },
];

export function PricingSection() {
  const [billing, setBilling] = useState<"monthly" | "annual">("monthly");

  return (
    <section
      id="pricing"
      className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8"
    >
      <div className="mb-12 flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
        <div className="max-w-2xl space-y-3">
          <p className="font-display text-xs font-bold uppercase tracking-[0.2em] text-pine/65">
            Affordable SaaS Pricing
          </p>
          <h2 className="font-display text-3xl font-extrabold tracking-tight text-pine sm:text-4xl">
            Built so cost never silences anyone.
          </h2>
          <p className="text-sm leading-relaxed text-pine/75">
            Legacy AAC apps demand ₹20,000+ upfront on locked hardware. TapTalk
            stays free for core speech and scales cleanly for clinics.
          </p>
        </div>

        {/* Billing Toggle */}
        <div
          className="inline-flex rounded-2xl border-2 border-cloud-border bg-cloud-card p-1"
          role="group"
          aria-label="Billing cycle"
        >
          <button
            type="button"
            onClick={() => setBilling("monthly")}
            className={cn(
              "min-h-[40px] rounded-xl px-4 text-xs font-extrabold transition cursor-pointer",
              billing === "monthly"
                ? "bg-pine text-cloud"
                : "text-pine/75 hover:text-pine"
            )}
          >
            Monthly
          </button>
          <button
            type="button"
            onClick={() => setBilling("annual")}
            className={cn(
              "inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-4 text-xs font-extrabold transition cursor-pointer",
              billing === "annual"
                ? "bg-pine text-cloud"
                : "text-pine/75 hover:text-pine"
            )}
          >
            <span>Annual</span>
            <span className="rounded-md bg-mint px-1.5 py-0.5 text-[10px] font-extrabold text-pine">
              -20%
            </span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {PLANS.map((plan) => {
          const price = billing === "monthly" ? plan.monthly : plan.annual;
          return (
            <div
              key={plan.name}
              className={cn(
                "flex flex-col justify-between rounded-[28px] p-7 transition",
                plan.featured
                  ? "bg-pine text-cloud shadow-[0_14px_0_0_#34D399]"
                  : "border-2 border-cloud-border bg-cloud-card text-pine"
              )}
            >
              <div className="space-y-5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-xl font-bold">
                    {plan.name}
                  </h3>
                  {plan.badge && (
                    <span className="rounded-full bg-mint px-3 py-1 font-display text-[10px] font-bold uppercase tracking-wider text-pine">
                      {plan.badge}
                    </span>
                  )}
                </div>

                <p
                  className={cn(
                    "text-sm leading-relaxed",
                    plan.featured ? "text-cloud/80" : "text-pine/75"
                  )}
                >
                  {plan.tagline}
                </p>

                <div className="flex items-baseline gap-1.5">
                  <span className="font-display text-4xl font-extrabold">
                    ₹{price.toLocaleString("en-IN")}
                  </span>
                  <span
                    className={cn(
                      "text-xs font-semibold",
                      plan.featured ? "text-cloud/70" : "text-pine/60"
                    )}
                  >
                    {price === 0 ? "/ forever" : "/ month"}
                  </span>
                </div>

                <ul className="space-y-3 border-t border-current/15 pt-5">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2.5 text-sm">
                      <span
                        className={cn(
                          "mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full",
                          plan.featured
                            ? "bg-mint text-pine"
                            : "bg-pine text-mint"
                        )}
                      >
                        <Check className="h-3 w-3 stroke-[3]" />
                      </span>
                      <span
                        className={
                          plan.featured ? "text-cloud/90" : "text-pine/85"
                        }
                      >
                        {feat}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <Link
                href={plan.href}
                className={cn(
                  "mt-8 inline-flex h-12 w-full items-center justify-center rounded-xl text-sm font-extrabold transition",
                  plan.featured
                    ? "bg-mint text-pine hover:bg-mint-hover"
                    : "bg-pine text-cloud hover:bg-pine-soft"
                )}
              >
                {plan.cta}
              </Link>
            </div>
          );
        })}
      </div>
    </section>
  );
}

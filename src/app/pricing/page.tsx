"use client";

import { useState } from "react";
import { Check, CheckCircle2, Minus } from "lucide-react";
import { Navbar } from "@/components/home/Navbar";
import { PricingSection } from "@/components/home/PricingSection";

const COMPARE_ROWS = [
  { feature: "Offline-first AAC symbol board & sentence strip", free: true, pro: true, clinic: true },
  { feature: "Local TTS & speech pacing (rate, pitch, volume)", free: true, pro: true, clinic: true },
  { feature: "Direct tap, dwell hold & single-switch auto-scan", free: true, pro: true, clinic: true },
  { feature: "Eye-contact & visual blink channel (Powered By Blink)", free: true, pro: true, clinic: true },
  { feature: "PIN-locked Caregiver Studio & AAA contrast mode", free: true, pro: true, clinic: true },
  { feature: "Multi-language adaptive phrasing (EN · తెలుగు · हिन्दी)", free: false, pro: true, clinic: true },
  { feature: "Unlimited custom photo & familiar phrase cards", free: false, pro: true, clinic: true },
  { feature: "QR code board backup, JSON export & cloud sync", free: false, pro: true, clinic: true },
  { feature: "6-contact home-radius alert network + chime", free: false, pro: true, clinic: true },
  { feature: "Multi-patient SLP dashboard (up to 50 profiles)", free: false, pro: false, clinic: true },
  { feature: "Remote vocabulary board deployment", free: false, pro: false, clinic: true },
  { feature: "WHO ATA CSV / PDF evaluation reports", free: false, pro: false, clinic: true },
];

const FAQS = [
  {
    q: "Does TapTalk really work without internet?",
    a: "Yes. Core boards, custom cards, uploaded photos, settings, and usage logs are stored locally inside IndexedDB and cached by a Service Worker.",
  },
  {
    q: "How do the automated home-radius alerts work?",
    a: "On Family Pro and Clinic plans, caregivers save up to 6 trusted contacts within the user's home radius. When a critical need is blinked, TapTalk broadcasts with a dedicated alert chime so the nearest caregiver responds immediately.",
  },
  {
    q: "Why is TapTalk so much cheaper than iPad AAC apps?",
    a: "TapTalk runs as a cross-platform PWA on any affordable Android phone, tablet, or laptop — eliminating expensive hardware lock-in and ₹20,000+ upfront licenses.",
  },
  {
    q: "Can speech clinics pilot TapTalk right now?",
    a: "Yes! Submit the pilot request form right next to these FAQs and we will onboard your school or clinic with multi-profile workspace access.",
  },
];

function CellIcon({ enabled }: { enabled: boolean }) {
  return enabled ? (
    <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-mint text-pine">
      <Check className="h-3.5 w-3.5 stroke-[3]" />
    </span>
  ) : (
    <Minus className="mx-auto h-4 w-4 text-pine/30" />
  );
}

export default function PricingPage() {
  const [orgName, setOrgName] = useState("");
  const [email, setEmail] = useState("");
  const [learners, setLearners] = useState("10–50");
  const [submitted, setSubmitted] = useState(false);

  function handlePilotSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!orgName.trim() || !email.trim()) return;
    setSubmitted(true);
  }

  return (
    <div className="min-h-screen bg-cloud text-pine">
      <Navbar />

      <main className="pb-20">
        <PricingSection showCompareLink={false} />

        {/* Feature Comparison Matrix */}
        <section className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
          <div className="rounded-3xl border border-cloud-border bg-cloud-card p-6 sm:p-8">
            <h2 className="mb-6 font-display text-2xl font-extrabold text-pine">
              Full Plan Comparison
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-cloud-border font-mono text-[11px] uppercase tracking-wider text-pine/65">
                    <th className="py-3 pr-4">Capability</th>
                    <th className="py-3 px-4 text-center">Individual</th>
                    <th className="py-3 px-4 text-center">Family Pro</th>
                    <th className="py-3 pl-4 text-center">Clinic &amp; School</th>
                  </tr>
                </thead>
                <tbody>
                  {COMPARE_ROWS.map((row) => (
                    <tr
                      key={row.feature}
                      className="border-b border-cloud-border/70 last:border-0"
                    >
                      <td className="py-3.5 pr-4 font-semibold text-pine">
                        {row.feature}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <CellIcon enabled={row.free} />
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <CellIcon enabled={row.pro} />
                      </td>
                      <td className="py-3.5 pl-4 text-center">
                        <CellIcon enabled={row.clinic} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* FAQ + Pilot Request */}
        <section id="pilot" className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-6">
              <h2 className="font-display text-2xl font-extrabold text-pine">
                Frequently Asked Questions
              </h2>
              {FAQS.map((faq) => (
                <div
                  key={faq.q}
                  className="rounded-2xl border border-cloud-border bg-cloud-card p-5 space-y-2"
                >
                  <h3 className="text-sm font-extrabold text-pine">{faq.q}</h3>
                  <p className="text-sm leading-relaxed text-pine/75">{faq.a}</p>
                </div>
              ))}
            </div>

            <div className="rounded-3xl bg-pine p-7 text-cloud lg:col-span-6">
              <h2 className="font-display text-2xl font-extrabold">
                Request a Clinic or School Pilot
              </h2>
              <p className="mt-2 text-sm text-cloud/80">
                Evaluate TapTalk with your students or patients and help shape
                our WHO ATA usability benchmarks.
              </p>

              {submitted ? (
                <div className="mt-6 flex items-start gap-3 rounded-2xl border border-mint/40 bg-pine-1 p-5">
                  <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-mint" />
                  <div className="space-y-1">
                    <p className="font-bold text-cloud">
                      Pilot request received for {orgName}!
                    </p>
                    <p className="text-xs text-cloud/75">
                      Demo confirmation recorded locally ({email} • {learners}{" "}
                      learners).
                    </p>
                  </div>
                </div>
              ) : (
                <form onSubmit={handlePilotSubmit} className="mt-6 space-y-4">
                  <input
                    type="text"
                    required
                    value={orgName}
                    onChange={(e) => setOrgName(e.target.value)}
                    placeholder="School, hospital, or clinic name"
                    className="h-12 w-full rounded-xl border border-cloud/20 bg-pine-1 px-4 text-sm font-semibold text-cloud placeholder:text-cloud/55"
                  />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Work email address"
                    className="h-12 w-full rounded-xl border border-cloud/20 bg-pine-1 px-4 text-sm font-semibold text-cloud placeholder:text-cloud/55"
                  />
                  <select
                    value={learners}
                    onChange={(e) => setLearners(e.target.value)}
                    className="h-12 w-full rounded-xl border border-cloud/20 bg-pine-1 px-4 text-sm font-bold text-cloud cursor-pointer"
                  >
                    <option value="1–10">1–10 learners / patients</option>
                    <option value="10–50">10–50 learners / patients</option>
                    <option value="50+">50+ learners / patients</option>
                  </select>
                  <button
                    type="submit"
                    className="inline-flex h-12 w-full items-center justify-center rounded-xl bg-mint text-sm font-extrabold text-pine transition hover:brightness-105 cursor-pointer"
                  >
                    Request Pilot Access
                  </button>
                </form>
              )}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

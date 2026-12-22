"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  HeartHandshake,
  ShieldCheck,
  Stethoscope,
  User,
} from "lucide-react";
import { TapTalkLogo } from "@/components/TapTalkLogo";
import { useTapTalkStore, type UserRole } from "@/store/useTapTalkStore";
import { cn } from "@/lib/utils";

interface DemoStoredUser {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  createdAt: string;
}

const DEMO_USERS_KEY = "taptalk-demo-users";

const ROLE_OPTIONS: {
  value: UserRole;
  label: string;
  description: string;
  icon: typeof User;
}[] = [
  {
    value: "individual",
    label: "Individual",
    description: "Communicate with tap, dwell, or eye-blink alerts.",
    icon: User,
  },
  {
    value: "caregiver",
    label: "Family Caregiver",
    description: "Customize boards, phrases, and quick-help needs.",
    icon: HeartHandshake,
  },
  {
    value: "clinician",
    label: "Speech Therapist / Clinic",
    description: "Configure patient profiles and review analytics.",
    icon: Stethoscope,
  },
];

function readDemoUsers(): DemoStoredUser[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(DEMO_USERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function RegisterPage() {
  const router = useRouter();
  const setUser = useTapTalkStore((state) => state.setUser);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>("caregiver");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    const trimmedName = name.trim();
    const trimmedEmail = email.trim().toLowerCase();

    if (!trimmedName) {
      setError("Please enter your full name.");
      return;
    }
    if (!trimmedEmail || !trimmedEmail.includes("@")) {
      setError("Please enter a valid email address.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }

    setSubmitting(true);

    const existing = readDemoUsers();
    const alreadyExists = existing.some(
      (u) => u.email.trim().toLowerCase() === trimmedEmail
    );

    if (alreadyExists) {
      setSubmitting(false);
      setError("An account with this email already exists. Try signing in.");
      return;
    }

    const newUser: DemoStoredUser = {
      name: trimmedName,
      email: trimmedEmail,
      password,
      role,
      createdAt: new Date().toISOString(),
    };

    try {
      window.localStorage.setItem(
        DEMO_USERS_KEY,
        JSON.stringify([...existing, newUser])
      );
    } catch {
      // Ignore storage quota errors in restricted browsing modes
    }

    setUser({
      name: newUser.name,
      email: newUser.email,
      role: newUser.role,
    });
    router.push("/dashboard");
  };

  return (
    <div className="min-h-screen bg-[#061814] text-[#ECEFED] bg-pine-grid">
      <div className="mx-auto flex min-h-screen max-w-6xl flex-col px-4 py-6 sm:px-6 lg:px-8">
        {/* Minimal top bar */}
        <header className="flex items-center justify-between gap-4">
          <Link href="/" aria-label="TapTalk home" className="shrink-0">
            <TapTalkLogo inverted />
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#1E4D40] bg-[#0B2821] px-3.5 py-2 text-xs font-bold text-[#ECEFED]/90 transition hover:border-[#34D399]/60 hover:text-[#ECEFED] sm:text-sm"
          >
            <ArrowLeft className="h-4 w-4 text-[#34D399]" />
            <span>Back to Home</span>
          </Link>
        </header>

        {/* Main registration layout */}
        <main className="flex flex-1 items-center justify-center py-8 sm:py-12">
          <div className="grid w-full max-w-4xl overflow-hidden rounded-3xl border border-[#184438] bg-[#0B2821] shadow-2xl shadow-black/40 lg:grid-cols-12">
            {/* Left info panel */}
            <section className="relative flex flex-col justify-between overflow-hidden bg-[#08201A] p-7 sm:p-9 lg:col-span-5 lg:border-r lg:border-[#184438]">
              <div className="pointer-events-none absolute -left-20 -top-20 h-56 w-56 rounded-full bg-[#34D399]/10 blur-3xl" />

              <div className="relative space-y-5">
                <div className="flex items-center gap-3">
                  <img
                    src="/logo-emblem-dark.png"
                    alt="TapTalk Emblem"
                    className="h-11 w-11 rounded-2xl border border-[#1E4D40] bg-[#0B2821] p-1.5 object-contain"
                  />
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#34D399]/35 bg-[#123A30] px-3 py-1 text-xs font-bold text-[#34D399]">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    <span>TapTalk — Powered By Blink</span>
                  </span>
                </div>
                <h1 className="font-display text-3xl font-extrabold leading-tight tracking-tight text-[#ECEFED]">
                  Create your <span className="text-[#34D399]">adaptive</span>{" "}
                  profile
                </h1>
                <p className="text-sm leading-relaxed text-[#ECEFED]/75">
                  Choose a role to tailor your assistive workspace. Your camera
                  calibration, custom emotion tiles, and 4–6 emergency contacts
                  stay saved offline on this device.
                </p>

                <div className="grid grid-cols-1 gap-2 pt-1 text-xs">
                  <div className="rounded-2xl border border-[#1E4D40] bg-[#0B2821]/85 px-3.5 py-2.5">
                    <p className="font-extrabold text-[#34D399]">
                      1. Calibrate Once
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#ECEFED]/65">
                      BLINK detects single-eye, squint, or head-pose mode.
                    </p>
                  </div>
                  <div className="rounded-2xl border border-[#1E4D40] bg-[#0B2821]/85 px-3.5 py-2.5">
                    <p className="font-extrabold text-[#34D399]">
                      2. Speak &amp; Alert Instantly
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#ECEFED]/65">
                      Look, blink, speak in 3 languages &amp; trigger 5s/10s
                      caregiver alarms.
                    </p>
                  </div>
                </div>
              </div>

              <div className="relative mt-6 rounded-2xl border border-[#184438] bg-[#0B2821] p-4 text-xs leading-relaxed text-[#ECEFED]/75">
                <p className="font-bold text-[#34D399]">Local-First Profile</p>
                <p className="mt-1">
                  Saved in IndexedDB &amp; localStorage — works offline with
                  optional FastAPI Expert Systems sync.
                </p>
              </div>
            </section>

            {/* Right form panel */}
            <section className="p-7 sm:p-9 lg:col-span-7">
              <div className="mb-6">
                <h2 className="font-display text-2xl font-extrabold text-[#ECEFED]">
                  Register
                </h2>
                <p className="mt-1 text-sm text-[#ECEFED]/65">
                  Set up your account in seconds and jump to the AAC board.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                <div>
                  <label
                    htmlFor="reg-name"
                    className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#ECEFED]/75"
                  >
                    Full Name
                  </label>
                  <input
                    id="reg-name"
                    type="text"
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Rivera"
                    className="w-full rounded-xl border border-[#1E4D40] bg-[#123A30] px-4 py-3 text-sm font-medium text-[#ECEFED] placeholder:text-[#ECEFED]/40 transition focus:border-[#34D399] focus:outline-none focus:ring-2 focus:ring-[#34D399]/30"
                  />
                </div>

                <div>
                  <label
                    htmlFor="reg-email"
                    className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#ECEFED]/75"
                  >
                    Email Address
                  </label>
                  <input
                    id="reg-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="alex@example.com"
                    className="w-full rounded-xl border border-[#1E4D40] bg-[#123A30] px-4 py-3 text-sm font-medium text-[#ECEFED] placeholder:text-[#ECEFED]/40 transition focus:border-[#34D399] focus:outline-none focus:ring-2 focus:ring-[#34D399]/30"
                  />
                </div>

                <div>
                  <label
                    htmlFor="reg-password"
                    className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#ECEFED]/75"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="reg-password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="At least 6 characters"
                      className="w-full rounded-xl border border-[#1E4D40] bg-[#123A30] px-4 py-3 pr-11 text-sm font-medium text-[#ECEFED] placeholder:text-[#ECEFED]/40 transition focus:border-[#34D399] focus:outline-none focus:ring-2 focus:ring-[#34D399]/30"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                      className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-[#ECEFED]/60 transition hover:text-[#34D399] cursor-pointer"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                <fieldset>
                  <legend className="mb-2 block text-xs font-bold uppercase tracking-wider text-[#ECEFED]/75">
                    Select Role
                  </legend>
                  <div className="grid gap-2.5 sm:grid-cols-3">
                    {ROLE_OPTIONS.map((option) => {
                      const Icon = option.icon;
                      const active = role === option.value;
                      return (
                        <button
                          key={option.value}
                          type="button"
                          onClick={() => setRole(option.value)}
                          aria-pressed={active}
                          className={cn(
                            "flex flex-col items-start rounded-xl border p-3 text-left transition cursor-pointer",
                            active
                              ? "border-[#34D399] bg-[#123A30] ring-1 ring-[#34D399]/40"
                              : "border-[#1E4D40] bg-[#08201A] hover:border-[#34D399]/50"
                          )}
                        >
                          <Icon
                            className={cn(
                              "mb-2 h-4 w-4",
                              active ? "text-[#34D399]" : "text-[#ECEFED]/60"
                            )}
                          />
                          <span className="text-xs font-extrabold leading-snug text-[#ECEFED]">
                            {option.label}
                          </span>
                          <span className="mt-1 text-[11px] leading-snug text-[#ECEFED]/60">
                            {option.description}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </fieldset>

                {error && (
                  <p
                    role="alert"
                    className="rounded-xl border border-amber-400/40 bg-amber-500/10 px-3.5 py-2.5 text-xs font-semibold text-amber-200"
                  >
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#34D399] px-5 py-3.5 text-sm font-extrabold text-[#061814] transition hover:bg-[#4ade80] disabled:opacity-60 cursor-pointer"
                >
                  <span>
                    {submitting
                      ? "Creating account..."
                      : "Create Account & Open Board"}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>

              <p className="mt-6 text-center text-sm text-[#ECEFED]/70">
                Already have an account?{" "}
                <Link
                  href="/login"
                  className="font-extrabold text-[#34D399] underline-offset-4 hover:underline"
                >
                  Sign in
                </Link>
              </p>
            </section>
          </div>
        </main>
      </div>
    </div>
  );
}

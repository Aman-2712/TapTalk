"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  ShieldCheck,
  Sparkles,
  WifiOff,
} from "lucide-react";
import { TapTalkLogo } from "@/components/TapTalkLogo";
import { useTapTalkStore, type UserRole } from "@/store/useTapTalkStore";

interface DemoStoredUser {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  createdAt?: string;
}

const DEMO_USERS_KEY = "taptalk-demo-users";

const DEMO_ACCOUNT: DemoStoredUser = {
  name: "Maya Sharma",
  email: "maya@taptalk.demo",
  password: "taptalk123",
  role: "caregiver",
};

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

export default function LoginPage() {
  const router = useRouter();
  const setUser = useTapTalkStore((state) => state.setUser);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleQuickFill = () => {
    setEmail(DEMO_ACCOUNT.email);
    setPassword(DEMO_ACCOUNT.password);
    setError(null);
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !password) {
      setError("Please enter both your email address and password.");
      return;
    }

    setSubmitting(true);

    const registeredUsers = readDemoUsers();
    const matched = registeredUsers.find(
      (u) => u.email.trim().toLowerCase() === trimmedEmail
    );

    if (matched) {
      if (matched.password !== password) {
        setSubmitting(false);
        setError("Incorrect password for this demo account.");
        return;
      }
      setUser({
        name: matched.name,
        email: matched.email,
        role: matched.role,
      });
      router.push("/dashboard");
      return;
    }

    if (
      trimmedEmail === DEMO_ACCOUNT.email &&
      password === DEMO_ACCOUNT.password
    ) {
      setUser({
        name: DEMO_ACCOUNT.name,
        email: DEMO_ACCOUNT.email,
        role: DEMO_ACCOUNT.role,
      });
      router.push("/dashboard");
      return;
    }

    setSubmitting(false);
    setError(
      "Account not found. Try the Demo Quick-Fill button or create a new account."
    );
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

        {/* Main auth layout */}
        <main className="flex flex-1 items-center justify-center py-10 sm:py-14">
          <div className="grid w-full max-w-4xl overflow-hidden rounded-3xl border border-[#184438] bg-[#0B2821] shadow-2xl shadow-black/40 lg:grid-cols-12">
            {/* Left interactive preview panel */}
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
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>TapTalk — Powered By Blink</span>
                  </span>
                </div>
                <h1 className="font-display text-3xl font-extrabold leading-tight tracking-tight text-[#ECEFED]">
                  Welcome back to your{" "}
                  <span className="text-[#34D399]">adaptive</span> voice studio
                </h1>
                <p className="text-sm leading-relaxed text-[#ECEFED]/75">
                  Calibrate once and let BLINK auto-adapt to single-eye, squint,
                  or head-pose tracking — with multilingual speech and instant
                  caregiver alarms.
                </p>

                {/* Live Capability Cards */}
                <div className="grid grid-cols-1 gap-2.5 pt-2">
                  {[
                    {
                      badge: "AUTO-ADAPT",
                      title: "Single-Eye, Squint & Head Pose",
                      sub: "Camera detects your natural eye & blink profile automatically",
                    },
                    {
                      badge: "REAL-TIME",
                      title: "5-Frame Median + One-Euro Gaze",
                      sub: "Steady cursor lock with intentional blink confirmation",
                    },
                    {
                      badge: "ALARM",
                      title: "5s / 10s Siren + Shake-to-Stop",
                      sub: "Broadcasts to 4 demo contacts + 2 custom numbers",
                    },
                  ].map((item) => (
                    <div
                      key={item.title}
                      className="rounded-2xl border border-[#1E4D40]/90 bg-[#0B2821]/85 px-3.5 py-2.5 transition hover:border-[#34D399]/50"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-extrabold text-[#ECEFED]">
                          {item.title}
                        </p>
                        <span className="rounded bg-[#123A30] px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#34D399]">
                          {item.badge}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-[#ECEFED]/60">
                        {item.sub}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="relative mt-6 space-y-2.5 border-t border-[#184438] pt-5 text-xs text-[#ECEFED]/80">
                <div className="flex items-start gap-2.5">
                  <WifiOff className="mt-0.5 h-4 w-4 shrink-0 text-[#34D399]" />
                  <span>
                    <strong className="text-[#ECEFED]">Offline-first:</strong>{" "}
                    Works completely local with FastAPI sync when online.
                  </span>
                </div>
                <div className="flex items-start gap-2.5">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#34D399]" />
                  <span>
                    <strong className="text-[#ECEFED]">One-click demo:</strong>{" "}
                    Hit <span className="text-[#34D399] font-bold">Demo Quick-Fill</span> to sign in instantly.
                  </span>
                </div>
              </div>
            </section>

            {/* Right form panel */}
            <section className="p-7 sm:p-9 lg:col-span-7">
              <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-2xl font-extrabold text-[#ECEFED]">
                    Sign In
                  </h2>
                  <p className="mt-1 text-sm text-[#ECEFED]/65">
                    Enter your credentials to open the AAC board.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleQuickFill}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#34D399]/50 bg-[#123A30] px-3 py-2 text-xs font-extrabold text-[#34D399] transition hover:bg-[#34D399] hover:text-[#061814] cursor-pointer"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Demo Quick-Fill</span>
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                <div>
                  <label
                    htmlFor="login-email"
                    className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#ECEFED]/75"
                  >
                    Email Address
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="maya@taptalk.demo"
                    className="w-full rounded-xl border border-[#1E4D40] bg-[#123A30] px-4 py-3 text-sm font-medium text-[#ECEFED] placeholder:text-[#ECEFED]/40 transition focus:border-[#34D399] focus:outline-none focus:ring-2 focus:ring-[#34D399]/30"
                  />
                </div>

                <div>
                  <label
                    htmlFor="login-password"
                    className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#ECEFED]/75"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="login-password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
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
                  <span>{submitting ? "Signing in..." : "Sign In to Board"}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>

              <p className="mt-6 text-center text-sm text-[#ECEFED]/70">
                New to TapTalk?{" "}
                <Link
                  href="/register"
                  className="font-extrabold text-[#34D399] underline-offset-4 hover:underline"
                >
                  Create an account
                </Link>
              </p>
            </section>
          </div>
        </main>
      </div>
    </div>
  );
}

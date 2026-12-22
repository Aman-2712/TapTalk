"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Lock, UserPlus } from "lucide-react";
import { TapTalkLogo } from "@/components/TapTalkLogo";
import { useTapTalkStore } from "@/store/useTapTalkStore";

interface AuthGateProps {
  children: React.ReactNode;
  toolName?: string;
}

export function AuthGate({ children, toolName = "this workspace" }: AuthGateProps) {
  const user = useTapTalkStore((s) => s.user);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setHydrated(true);
  }, []);

  if (!hydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-pine text-cloud">
        <span className="font-mono text-xs uppercase tracking-[0.2em] text-mint">
          Loading workspace…
        </span>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-pine bg-pine-grid px-5 py-16 text-cloud">
        <div className="mb-8">
          <TapTalkLogo inverted showTagline />
        </div>
        <div className="w-full max-w-md rounded-3xl bg-pine-1 p-8 text-center shadow-2xl">
          <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-pine-2 text-mint">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="font-display text-2xl font-extrabold text-cloud">
            Sign in required
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-cloud/72">
            Please sign in or create a demo account to access{" "}
            <strong className="text-mint">{toolName}</strong>.
          </p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/login"
              className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-mint px-5 text-sm font-extrabold text-pine transition hover:brightness-105"
            >
              <span>Sign In</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/register"
              className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-pine-2 px-5 text-sm font-bold text-cloud transition hover:bg-pine-3"
            >
              <UserPlus className="h-4 w-4 text-mint" />
              <span>Register</span>
            </Link>
          </div>
          <Link
            href="/"
            className="mt-6 inline-block text-xs font-semibold text-cloud/55 transition hover:text-mint"
          >
            ← Back to Home
          </Link>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}

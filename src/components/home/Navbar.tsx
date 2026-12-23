"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  LogIn,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { TapTalkLogo } from "@/components/TapTalkLogo";
import { useTapTalkStore } from "@/store/useTapTalkStore";
import { cn } from "@/lib/utils";

const PUBLIC_NAV_LINKS = [
  { href: "/#eye-gaze", label: "Eye-Gaze" },
  { href: "/#handshake-bridge-heading", label: "Bridge" },
  { href: "/#blink-engine", label: "BLINK Engine" },
  { href: "/#alerts", label: "Alerts" },
  { href: "/#pricing", label: "Pricing" },
];

const APP_NAV_LINKS = [
  { href: "/dashboard", label: "Workspace" },
  { href: "/eye-gaze/live", label: "Live Gaze" },
  { href: "/eye-gaze/calibrate", label: "Calibrate" },
  { href: "/alerts", label: "Alerts" },
  { href: "/studio", label: "Phrases" },
  { href: "/simulations", label: "Simulations" },
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "TT";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const isHome = pathname === "/";
  const isAppRoute =
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/board") ||
    pathname.startsWith("/eye-gaze") ||
    pathname.startsWith("/alerts") ||
    pathname.startsWith("/calibration") ||
    pathname.startsWith("/studio") ||
    pathname.startsWith("/simulations") ||
    pathname.startsWith("/accessibility") ||
    pathname.startsWith("/analytics");

  const user = useTapTalkStore((state) => state.user);
  const logout = useTapTalkStore((state) => state.logout);
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setHydrated(true);
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const currentUser = hydrated ? user : null;
  const navLinks = isAppRoute && currentUser ? APP_NAV_LINKS : PUBLIC_NAV_LINKS;

  function handleLogout() {
    logout();
    setMenuOpen(false);
    router.push("/");
  }

  return (
    <header
      className={cn(
        "z-50 transition-all duration-300",
        isHome
          ? scrolled
            ? "fixed inset-x-0 top-0 border-b border-white/10 bg-[#061814]/95 backdrop-blur-md"
            : "fixed inset-x-0 top-0 border-b border-transparent bg-gradient-to-b from-[#061814] via-[#061814]/85 to-transparent"
          : "sticky top-0 border-b border-cloud-border bg-cloud/95 backdrop-blur-md"
      )}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-2.5 sm:px-6 sm:py-3 lg:px-8">
        <Link
          href={isAppRoute && currentUser ? "/dashboard" : "/"}
          className="shrink-0"
          aria-label="TapTalk home"
        >
          <TapTalkLogo inverted={isHome} />
        </Link>

        {/* Desktop Nav — Strictly divided: Public sections vs App workspace */}
        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-1 lg:flex"
        >
          {navLinks.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "rounded-xl px-3.5 py-2 text-sm font-bold transition whitespace-nowrap",
                  isHome
                    ? "text-[#ECEFED]/85 hover:bg-white/10 hover:text-[#ECEFED]"
                    : active
                    ? "bg-pine text-cloud"
                    : "text-pine/85 hover:bg-mint-soft/70 hover:text-pine"
                )}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Right Actions */}
        <div className="flex shrink-0 items-center gap-2">
          {currentUser ? (
            <>
              {!isAppRoute && (
                <Link
                  href="/dashboard"
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-mint px-4 text-xs font-extrabold text-pine transition hover:brightness-105 whitespace-nowrap sm:h-11 sm:text-sm"
                >
                  <span>Dashboard</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              )}
              <span
                title={`${currentUser.name} (${currentUser.role})`}
                className={cn(
                  "hidden h-10 w-10 items-center justify-center rounded-xl text-xs font-extrabold sm:inline-flex sm:h-11 sm:w-11",
                  isHome
                    ? "bg-pine-2 text-mint"
                    : "bg-pine text-mint"
                )}
              >
                {getInitials(currentUser.name)}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className={cn(
                  "hidden h-10 items-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition cursor-pointer sm:inline-flex sm:h-11",
                  isHome
                    ? "border-white/15 bg-white/8 text-cloud hover:bg-white/15"
                    : "border-cloud-border bg-cloud-card text-pine hover:border-pine"
                )}
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign out</span>
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className={cn(
                  "inline-flex h-10 items-center gap-1.5 rounded-xl border px-3.5 text-xs font-bold transition whitespace-nowrap sm:h-11 sm:text-sm",
                  isHome
                    ? "border-white/20 bg-white/8 text-cloud hover:bg-white/15"
                    : "border-cloud-border bg-cloud-card text-pine hover:border-pine"
                )}
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>Sign In</span>
              </Link>
              <Link
                href="/register"
                className="inline-flex h-10 items-center gap-1 rounded-xl bg-mint px-3.5 text-xs font-extrabold text-pine transition hover:brightness-105 whitespace-nowrap sm:h-11 sm:px-4 sm:text-sm"
              >
                <span>Get Started</span>
              </Link>
            </>
          )}

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            aria-expanded={menuOpen}
            className={cn(
              "inline-flex h-10 w-10 items-center justify-center rounded-xl border lg:hidden cursor-pointer sm:h-11 sm:w-11",
              isHome
                ? "border-white/15 bg-white/8 text-[#ECEFED] hover:bg-white/15"
                : "border-cloud-border bg-cloud-card text-pine"
            )}
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile / Tablet Drawer */}
      {menuOpen && (
        <nav
          aria-label="Mobile navigation"
          className={cn(
            "border-t px-4 py-3 lg:hidden",
            isHome
              ? "border-white/10 bg-[#061814]/95 backdrop-blur-md"
              : "border-cloud-border bg-cloud-card"
          )}
        >
          <div className="flex flex-col gap-1">
            {navLinks.map((link) => {
              const active = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMenuOpen(false)}
                  className={cn(
                    "rounded-xl px-4 py-3 text-sm font-bold transition",
                    isHome
                      ? "text-[#ECEFED] hover:bg-white/10"
                      : active
                      ? "bg-pine text-cloud"
                      : "text-pine hover:bg-mint-soft"
                  )}
                >
                  {link.label}
                </Link>
              );
            })}
            {currentUser && (
              <button
                type="button"
                onClick={handleLogout}
                className={cn(
                  "mt-1 rounded-xl px-4 py-3 text-left text-sm font-bold transition cursor-pointer",
                  isHome ? "text-mint hover:bg-white/10" : "text-pine hover:bg-mint-soft"
                )}
              >
                Sign out ({currentUser.name})
              </button>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}

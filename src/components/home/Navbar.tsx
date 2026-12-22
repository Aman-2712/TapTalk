"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ArrowUpRight,
  Contrast,
  LogIn,
  LogOut,
  Menu,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";
import { TapTalkLogo } from "@/components/TapTalkLogo";
import { useTapTalkStore } from "@/store/useTapTalkStore";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { href: "/studio", label: "Studio" },
  { href: "/accessibility", label: "Accessibility" },
  { href: "/analytics", label: "Analytics" },
  { href: "/pricing", label: "Pricing" },
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "TT";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function Navbar() {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const isOnline = useTapTalkStore((state) => state.isOnline);
  const contrast = useTapTalkStore((state) => state.accessibility.contrast);
  const user = useTapTalkStore((state) => state.user);
  const logout = useTapTalkStore((state) => state.logout);
  const updateAccessibility = useTapTalkStore(
    (state) => state.updateAccessibility
  );
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const currentUser = mounted ? user : null;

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
        <Link href="/" className="shrink-0" aria-label="TapTalk home">
          <TapTalkLogo inverted={isHome} />
        </Link>

        {/* Desktop Multi-Page Navigation */}
        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-1 lg:flex"
        >
          {NAV_LINKS.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "rounded-xl px-3.5 py-2 text-sm font-bold transition whitespace-nowrap",
                  isHome
                    ? active
                      ? "bg-[#ECEFED] text-pine"
                      : "text-[#ECEFED]/85 hover:bg-white/10 hover:text-[#ECEFED]"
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
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <span
            className={cn(
              "hidden items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold lg:inline-flex whitespace-nowrap",
              isHome
                ? isOnline
                  ? "border-white/15 bg-white/8 text-[#ECEFED] backdrop-blur-sm"
                  : "border-mint/50 bg-[#061814]/80 text-[#ECEFED]"
                : isOnline
                  ? "border-cloud-border bg-cloud-card text-pine"
                  : "border-pine bg-pine text-cloud"
            )}
            title={
              isOnline
                ? "Connected — offline cache ready"
                : "Offline mode active — running locally"
            }
          >
            {isOnline ? (
              <Wifi
                className={cn(
                  "h-3.5 w-3.5",
                  isHome ? "text-mint" : "text-pine"
                )}
              />
            ) : (
              <WifiOff className="h-3.5 w-3.5 text-mint" />
            )}
            <span>{isOnline ? "Offline Ready" : "Offline Active"}</span>
          </span>

          <button
            type="button"
            onClick={() =>
              updateAccessibility({
                contrast: contrast === "standard" ? "high" : "standard",
              })
            }
            aria-label={
              contrast === "high"
                ? "Switch to standard contrast"
                : "Switch to high contrast"
            }
            title={
              contrast === "high" ? "High Contrast: ON" : "High Contrast: OFF"
            }
            className={cn(
              "inline-flex h-10 w-10 items-center justify-center rounded-xl border transition cursor-pointer sm:h-11 sm:w-11",
              contrast === "high"
                ? isHome
                  ? "border-mint bg-mint text-pine"
                  : "border-pine bg-pine text-mint"
                : isHome
                  ? "border-white/15 bg-white/8 text-[#ECEFED] hover:border-mint/60 hover:bg-white/15"
                  : "border-cloud-border bg-cloud-card text-pine hover:border-pine"
            )}
          >
            <Contrast className="h-4 w-4" />
          </button>

          {currentUser ? (
            <div className="hidden items-center gap-1.5 sm:inline-flex">
              <span
                title={`${currentUser.name} (${currentUser.role})`}
                className={cn(
                  "inline-flex h-10 w-10 items-center justify-center rounded-xl border text-xs font-extrabold sm:h-11 sm:w-11",
                  isHome
                    ? "border-[#34D399]/50 bg-[#123A30] text-[#34D399]"
                    : "border-pine/25 bg-mint-soft text-pine"
                )}
              >
                {getInitials(currentUser.name)}
              </span>
              <button
                type="button"
                onClick={logout}
                aria-label="Sign out"
                title="Sign out"
                className={cn(
                  "inline-flex h-10 items-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition whitespace-nowrap cursor-pointer sm:h-11",
                  isHome
                    ? "border-white/15 bg-white/8 text-[#ECEFED] hover:border-mint/60 hover:bg-white/15"
                    : "border-cloud-border bg-cloud-card text-pine hover:border-pine"
                )}
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden xl:inline">Sign out</span>
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className={cn(
                "hidden h-10 items-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition whitespace-nowrap sm:inline-flex sm:h-11 sm:text-sm",
                isHome
                  ? "border-white/15 bg-white/8 text-[#ECEFED] hover:border-mint/60 hover:bg-white/15"
                  : "border-cloud-border bg-cloud-card text-pine hover:border-pine"
              )}
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>Sign In</span>
            </Link>
          )}

          <Link
            href="/board"
            className="inline-flex h-10 items-center gap-1 rounded-xl bg-mint px-3 text-xs font-extrabold text-pine transition hover:bg-mint-hover whitespace-nowrap sm:h-11 sm:gap-1.5 sm:px-4 sm:text-sm"
          >
            <span>Open Board</span>
            <ArrowUpRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </Link>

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
            {NAV_LINKS.map((link) => {
              const active = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMenuOpen(false)}
                  className={cn(
                    "rounded-xl px-4 py-3 text-sm font-bold transition",
                    isHome
                      ? active
                        ? "bg-mint text-pine"
                        : "text-[#ECEFED] hover:bg-white/10"
                      : active
                        ? "bg-pine text-cloud"
                        : "text-pine hover:bg-mint-soft"
                  )}
                >
                  {link.label}
                </Link>
              );
            })}
            <div
              className={cn(
                "mt-2 border-t pt-2",
                isHome ? "border-white/10" : "border-cloud-border"
              )}
            >
              {currentUser ? (
                <div className="flex items-center justify-between gap-2 px-2 py-1.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={cn(
                        "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border text-xs font-extrabold",
                        isHome
                          ? "border-[#34D399]/50 bg-[#123A30] text-[#34D399]"
                          : "border-pine/25 bg-mint-soft text-pine"
                      )}
                    >
                      {getInitials(currentUser.name)}
                    </span>
                    <div className="min-w-0">
                      <p
                        className={cn(
                          "truncate text-sm font-bold",
                          isHome ? "text-[#ECEFED]" : "text-pine"
                        )}
                      >
                        {currentUser.name}
                      </p>
                      <p
                        className={cn(
                          "truncate text-xs capitalize",
                          isHome ? "text-[#ECEFED]/65" : "text-pine/65"
                        )}
                      >
                        {currentUser.role}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      logout();
                      setMenuOpen(false);
                    }}
                    className={cn(
                      "inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition cursor-pointer",
                      isHome
                        ? "border-white/15 bg-white/8 text-[#ECEFED] hover:bg-white/15"
                        : "border-cloud-border bg-cloud text-pine hover:border-pine"
                    )}
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>Sign out</span>
                  </button>
                </div>
              ) : (
                <Link
                  href="/login"
                  onClick={() => setMenuOpen(false)}
                  className={cn(
                    "flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-bold transition",
                    isHome
                      ? "text-[#34D399] hover:bg-white/10"
                      : "text-pine hover:bg-mint-soft"
                  )}
                >
                  <LogIn className="h-4 w-4" />
                  <span>Sign In</span>
                </Link>
              )}
            </div>
          </div>
        </nav>
      )}
    </header>
  );
}

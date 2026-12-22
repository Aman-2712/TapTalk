"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  ArrowUpRight,
  Contrast,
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

export function Navbar() {
  const pathname = usePathname();
  const isOnline = useTapTalkStore((state) => state.isOnline);
  const contrast = useTapTalkStore((state) => state.accessibility.contrast);
  const updateAccessibility = useTapTalkStore(
    (state) => state.updateAccessibility
  );
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-cloud-border bg-cloud/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-2.5 sm:px-6 sm:py-3 lg:px-8">
        <Link href="/" className="shrink-0" aria-label="TapTalk home">
          <TapTalkLogo />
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
                  active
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
              isOnline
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
              <Wifi className="h-3.5 w-3.5 text-pine" />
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
                ? "border-pine bg-pine text-mint"
                : "border-cloud-border bg-cloud-card text-pine hover:border-pine"
            )}
          >
            <Contrast className="h-4 w-4" />
          </button>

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
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-cloud-border bg-cloud-card text-pine lg:hidden cursor-pointer sm:h-11 sm:w-11"
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile / Tablet Drawer */}
      {menuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="border-t border-cloud-border bg-cloud-card px-4 py-3 lg:hidden"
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
                    active
                      ? "bg-pine text-cloud"
                      : "text-pine hover:bg-mint-soft"
                  )}
                >
                  {link.label}
                </Link>
              );
            })}
          </div>
        </nav>
      )}
    </header>
  );
}

"use client";

import { useEffect } from "react";

const WHEEL_SPEED = 0.62;
const LERP_FACTOR = 0.095;

export function SmoothScroll() {
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (window.matchMedia("(pointer: coarse)").matches) return;

    let currentY = window.scrollY;
    let targetY = window.scrollY;
    let rafId: number | null = null;
    let isAnimating = false;

    const getMaxScroll = () =>
      Math.max(0, document.documentElement.scrollHeight - window.innerHeight);

    const hasScrollableAncestor = (el: EventTarget | null): boolean => {
      let node = el as HTMLElement | null;
      while (node && node !== document.body && node !== document.documentElement) {
        const style = window.getComputedStyle(node);
        const overflowY = style.overflowY;
        if (
          (overflowY === "auto" || overflowY === "scroll") &&
          node.scrollHeight > node.clientHeight
        ) {
          return true;
        }
        node = node.parentElement;
      }
      return false;
    };

    const animate = () => {
      const diff = targetY - currentY;
      if (Math.abs(diff) < 0.5) {
        currentY = targetY;
        window.scrollTo({ top: currentY, behavior: "instant" as ScrollBehavior });
        isAnimating = false;
        rafId = null;
        return;
      }
      currentY += diff * LERP_FACTOR;
      window.scrollTo({ top: currentY, behavior: "instant" as ScrollBehavior });
      rafId = window.requestAnimationFrame(animate);
    };

    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey || e.defaultPrevented) return;
      if (hasScrollableAncestor(e.target)) return;

      e.preventDefault();
      const maxScroll = getMaxScroll();
      if (!isAnimating) {
        currentY = window.scrollY;
        targetY = window.scrollY;
      }
      targetY = Math.max(0, Math.min(maxScroll, targetY + e.deltaY * WHEEL_SPEED));

      if (!isAnimating) {
        isAnimating = true;
        rafId = window.requestAnimationFrame(animate);
      }
    };

    const onNativeScroll = () => {
      if (!isAnimating) {
        currentY = window.scrollY;
        targetY = window.scrollY;
      }
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("scroll", onNativeScroll, { passive: true });

    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("scroll", onNativeScroll);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return null;
}

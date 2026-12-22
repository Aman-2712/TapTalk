import { cn } from "@/lib/utils";

interface TapTalkLogoProps {
  className?: string;
  inverted?: boolean;
  showTagline?: boolean;
}

export function TapTalkLogo({
  className,
  inverted = false,
  showTagline = false,
}: TapTalkLogoProps) {
  const src = inverted ? "/logo-emblem-dark.png" : "/logo-emblem-light.png";

  return (
    <span
      className={cn(
        "inline-flex items-center select-none",
        showTagline ? "gap-3" : "gap-1.5 sm:gap-2",
        className
      )}
    >
      {/* 3D sculpted hands + viewfinder + Yippee Yellow voice wave */}
      <img
        src={src}
        alt=""
        width={64}
        height={64}
        className={cn(
          "shrink-0 object-contain",
          showTagline
            ? "h-16 w-16 sm:h-20 sm:w-20"
            : "h-11 w-11 sm:h-13 sm:w-13"
        )}
        aria-hidden="true"
      />

      {/* Wordmark (no divider line, optically aligned with emblem) */}
      <span className="flex flex-col justify-center leading-none -mt-0.5">
        <span
          className={cn(
            "font-logo font-bold tracking-tight",
            showTagline ? "text-3xl sm:text-4xl" : "text-xl sm:text-[26px]",
            inverted ? "text-cloud" : "text-pine"
          )}
        >
          Tap
          <span
            className={cn(
              "underline decoration-[3px] underline-offset-4",
              inverted
                ? "text-[#FACC15] decoration-cloud"
                : "text-[#D99B08] decoration-pine"
            )}
          >
            Talk
          </span>
        </span>
        <span
          className={cn(
            "font-sans font-semibold tracking-[0.06em] whitespace-nowrap",
            showTagline ? "mt-2 text-xs" : "mt-1 text-[9px] sm:text-[10px]",
            inverted ? "text-cloud/65" : "text-pine/60"
          )}
        >
          Powered By Blink
        </span>
      </span>
    </span>
  );
}

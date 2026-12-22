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
  const dividerClass = inverted ? "bg-cloud/35" : "bg-pine/25";
  const src = inverted ? "/logo-emblem-dark.png" : "/logo-emblem-light.png";

  return (
    <span
      className={cn(
        "inline-flex items-center gap-2.5 select-none sm:gap-3",
        className
      )}
    >
      {/* Realistic extracted framing-hands + Mint voice-wave emblem */}
      <img
        src={src}
        alt=""
        width={56}
        height={56}
        className={cn(
          "shrink-0 object-contain",
          showTagline ? "h-14 w-14 sm:h-16 sm:w-16" : "h-11 w-11 sm:h-12 sm:w-12"
        )}
        aria-hidden="true"
      />

      {/* Hairline vertical divider */}
      <span
        className={cn(
          "w-[1.5px] shrink-0 rounded-full",
          showTagline ? "h-10" : "h-8",
          dividerClass
        )}
        aria-hidden="true"
      />

      {/* Wordmark + optional tagline */}
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            "font-logo font-bold tracking-wide",
            showTagline ? "text-2xl sm:text-3xl" : "text-xl sm:text-[26px]",
            inverted ? "text-cloud" : "text-pine"
          )}
        >
          Tap
          <span
            className={
              inverted
                ? "text-mint"
                : "text-pine underline decoration-mint decoration-4 underline-offset-4"
            }
          >
            Talk
          </span>
        </span>
        {showTagline && (
          <span
            className={cn(
              "mt-1.5 font-display text-[10px] font-bold uppercase tracking-[0.2em]",
              inverted ? "text-cloud/65" : "text-pine/60"
            )}
          >
            Assistive Communication
          </span>
        )}
      </span>
    </span>
  );
}

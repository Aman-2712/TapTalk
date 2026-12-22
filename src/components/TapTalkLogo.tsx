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
  const handFill = inverted ? "#F6F9F8" : "#061814";
  const bracketStroke = inverted ? "#F6F9F8" : "#061814";
  const dividerClass = inverted ? "bg-cloud/35" : "bg-pine/25";

  return (
    <span
      className={cn(
        "inline-flex items-center gap-2.5 select-none sm:gap-3",
        className
      )}
    >
      {/* Emblem: Framing hands + corner viewfinder + Mint voice wave */}
      <svg
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-9 w-9 shrink-0 sm:h-10 sm:w-10"
        aria-hidden="true"
      >
        {/* Top-left viewfinder bracket */}
        <path
          d="M12 25 V17 C12 13.7 14.7 11 18 11 H26"
          stroke={bracketStroke}
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        {/* Bottom-right viewfinder bracket */}
        <path
          d="M52 39 V47 C52 50.3 49.3 53 46 53 H38"
          stroke={bracketStroke}
          strokeWidth="3.2"
          strokeLinecap="round"
        />

        {/* Top-right framing hand */}
        <path
          d="M36 14 L49 14 C51.2 14 52.8 15.2 53.5 17.2 L55.5 23.5 C56.1 25.4 55.2 27.5 53.4 28.4 L48.2 31.2 C47 31.8 45.6 31.3 45 30.2 L42.8 25.6 L36.5 25.6 C34.8 25.6 33.5 24.3 33.5 22.8 C33.5 21.5 34.6 20.5 36 20.5 L42.5 20.5 L35.2 18.8 C33.9 18.5 33.1 17.2 33.4 15.9 C33.7 14.8 34.8 14 36 14 Z"
          fill={handFill}
        />
        <path
          d="M34 11.5 H44.5 C46 11.5 47 12.4 47 13.6 C47 14.8 46 15.7 44.5 15.7 H34 C32.6 15.7 31.6 14.8 31.6 13.6 C31.6 12.4 32.6 11.5 34 11.5 Z"
          fill={handFill}
        />

        {/* Bottom-left framing hand */}
        <path
          d="M28 50 L15 50 C12.8 50 11.2 48.8 10.5 46.8 L8.5 40.5 C7.9 38.6 8.8 36.5 10.6 35.6 L15.8 32.8 C17 32.2 18.4 32.7 19 33.8 L21.2 38.4 L27.5 38.4 C29.2 38.4 30.5 39.7 30.5 41.2 C30.5 42.5 29.4 43.5 28 43.5 L21.5 43.5 L28.8 45.2 C30.1 45.5 30.9 46.8 30.6 48.1 C30.3 49.2 29.2 50 28 50 Z"
          fill={handFill}
        />
        <path
          d="M30 52.5 H19.5 C18 52.5 17 51.6 17 50.4 C17 49.2 18 48.3 19.5 48.3 H30 C31.4 48.3 32.4 49.2 32.4 50.4 C32.4 51.6 31.4 52.5 30 52.5 Z"
          fill={handFill}
        />

        {/* Center voice soundwave bars in signature Mint (#34D399) */}
        <rect x="22" y="29" width="2.8" height="6" rx="1.4" fill="#34D399" />
        <rect x="26.4" y="25" width="2.8" height="14" rx="1.4" fill="#34D399" />
        <rect x="30.8" y="21" width="2.8" height="22" rx="1.4" fill="#34D399" />
        <rect x="35.2" y="25" width="2.8" height="14" rx="1.4" fill="#34D399" />
        <rect x="39.6" y="29" width="2.8" height="6" rx="1.4" fill="#34D399" />
      </svg>

      {/* Hairline vertical divider */}
      <span
        className={cn("h-7 w-[1.5px] shrink-0 rounded-full", dividerClass)}
        aria-hidden="true"
      />

      {/* Wordmark + optional subtle tagline */}
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            "font-logo text-xl font-bold tracking-wide sm:text-2xl",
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
              "mt-1 font-display text-[9px] font-bold uppercase tracking-[0.2em]",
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

import { cn } from "@/lib/utils";

interface TapTalkLogoProps {
  className?: string;
  inverted?: boolean;
}

export function TapTalkLogo({ className, inverted = false }: TapTalkLogoProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 select-none sm:gap-2.5",
        className
      )}
    >
      <span
        className={cn(
          "inline-flex h-8 w-8 items-center justify-center rounded-lg sm:h-10 sm:w-10 sm:rounded-xl",
          inverted ? "bg-cloud text-pine" : "bg-pine text-cloud"
        )}
        aria-hidden="true"
      >
        <span className="flex items-center gap-0.5 sm:gap-1">
          <span
            className={cn(
              "h-1.5 w-1.5 rounded-full sm:h-2 sm:w-2",
              inverted ? "bg-pine" : "bg-cloud"
            )}
          />
          <span className="h-2 w-2 rounded-full bg-mint sm:h-2.5 sm:w-2.5" />
          <span
            className={cn(
              "h-1.5 w-1.5 rounded-full sm:h-2 sm:w-2",
              inverted ? "bg-pine" : "bg-cloud"
            )}
          />
        </span>
      </span>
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
    </span>
  );
}

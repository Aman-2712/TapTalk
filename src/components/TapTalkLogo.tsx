import { cn } from "@/lib/utils";

interface TapTalkLogoProps {
  className?: string;
  inverted?: boolean;
}

export function TapTalkLogo({ className, inverted = false }: TapTalkLogoProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2.5 select-none",
        className
      )}
    >
      <span
        className={cn(
          "inline-flex h-10 w-10 items-center justify-center rounded-xl",
          inverted ? "bg-cloud text-pine" : "bg-pine text-cloud"
        )}
        aria-hidden="true"
      >
        <span className="flex items-center gap-1">
          <span
            className={cn(
              "h-2 w-2 rounded-full",
              inverted ? "bg-pine" : "bg-cloud"
            )}
          />
          <span className="h-2.5 w-2.5 rounded-full bg-mint" />
          <span
            className={cn(
              "h-2 w-2 rounded-full",
              inverted ? "bg-pine" : "bg-cloud"
            )}
          />
        </span>
      </span>
      <span
        className={cn(
          "font-logo text-2xl font-bold tracking-wide",
          inverted ? "text-cloud" : "text-pine"
        )}
      >
        Tap<span className="text-mint">Talk</span>
      </span>
    </span>
  );
}

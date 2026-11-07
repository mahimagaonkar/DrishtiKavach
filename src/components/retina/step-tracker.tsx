import { Check } from "lucide-react";

import { cn } from "@/lib/utils";

export const WORKFLOW_STEPS = ["Sign in", "Find patient", "Scan", "Report"] as const;

/** `current` is 1-based. */
export function StepTracker({ current, className }: { current: number; className?: string }) {
  return (
    <ol className={cn("flex items-center gap-1.5 sm:gap-2", className)} aria-label="Workflow progress">
      {WORKFLOW_STEPS.map((label, i) => {
        const n = i + 1;
        const done = n < current;
        const active = n === current;
        return (
          <li key={label} className="flex items-center gap-1.5 sm:gap-2" aria-current={active ? "step" : undefined}>
            <span
              className={cn(
                "flex items-center gap-2 rounded-full px-1 py-1 pr-1 transition-all duration-500 sm:pr-3",
                active && "bg-primary/12 ring-1 ring-primary/40",
              )}
            >
              <span
                className={cn(
                  "grid size-6 place-items-center rounded-full font-mono text-[0.65rem] font-semibold transition-all duration-500",
                  done && "bg-primary text-primary-foreground",
                  active && "bg-gradient-primary text-primary-foreground shadow-glow",
                  !done && !active && "bg-muted text-muted-foreground",
                )}
              >
                {done ? <Check className="size-3.5" /> : n}
              </span>
              <span
                className={cn(
                  "hidden text-xs font-medium sm:inline",
                  active ? "text-foreground" : "text-muted-foreground",
                )}
              >
                {label}
              </span>
            </span>
            {n < WORKFLOW_STEPS.length && (
              <span className={cn("h-px w-4 transition-colors duration-500 sm:w-6", done ? "bg-primary" : "bg-border")} />
            )}
          </li>
        );
      })}
    </ol>
  );
}

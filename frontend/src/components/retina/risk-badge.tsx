import { cva } from "class-variance-authority";

import type { RiskLevel } from "@/lib/retina-data";
import { cn } from "@/lib/utils";

const riskBadge = cva(
  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[0.65rem] font-semibold uppercase tracking-wider",
  {
    variants: {
      risk: {
        high: "border-risk-high/40 bg-risk-high/15 text-risk-high",
        moderate: "border-risk-moderate/40 bg-risk-moderate/15 text-risk-moderate",
        low: "border-risk-low/40 bg-risk-low/15 text-risk-low",
      },
    },
  },
);

const dot = cva("size-1.5 rounded-full", {
  variants: {
    risk: {
      high: "bg-risk-high animate-pulse",
      moderate: "bg-risk-moderate animate-pulse",
      low: "bg-risk-low",
    },
  },
});

const LABEL: Record<RiskLevel, string> = { high: "High", moderate: "Moderate", low: "Low" };

export function RiskBadge({ risk, className }: { risk: RiskLevel; className?: string }) {
  return (
    <span className={cn(riskBadge({ risk }), className)}>
      <span className={dot({ risk })} />
      {LABEL[risk]} risk
    </span>
  );
}

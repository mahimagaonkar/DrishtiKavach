import { cva } from "class-variance-authority";
import { AlertTriangle, CalendarClock, ShieldAlert, ShieldCheck } from "lucide-react";

import { useAnimatedNumber } from "@/hooks/use-animated-number";
import {
  HIGH_RISK_THRESHOLD,
  MODERATE_RISK_THRESHOLD,
  RISK_COPY,
  type DiagnosticResult,
  type RiskLevel,
} from "@/lib/retina-data";
import { cn } from "@/lib/utils";

const banner = cva("relative overflow-hidden rounded-2xl border-2 p-6", {
  variants: {
    risk: {
      high: "border-risk-high bg-risk-high/10 animate-flash-border",
      moderate: "border-risk-moderate bg-risk-moderate/10 animate-pulse-border",
      low: "border-risk-low/70 bg-risk-low/10 animate-steady-glow",
    },
  },
});

const toneText = cva("", {
  variants: { risk: { high: "text-risk-high", moderate: "text-risk-moderate", low: "text-risk-low" } },
});

const ICON: Record<RiskLevel, typeof ShieldAlert> = {
  high: ShieldAlert,
  moderate: AlertTriangle,
  low: ShieldCheck,
};

export function TriageBanner({ result }: { result: DiagnosticResult }) {
  const Icon = ICON[result.risk];
  const copy = RISK_COPY[result.risk];

  return (
    <div key={result.id} className="animate-fade-in-down">
      <div className={banner({ risk: result.risk })} role="alert">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          <span
            className={cn(
              "grid size-14 shrink-0 place-items-center rounded-2xl bg-background/50",
              toneText({ risk: result.risk }),
            )}
          >
            <Icon className="size-7" />
          </span>
          <div className="min-w-0 space-y-2">
            <p className="font-mono text-[0.65rem] uppercase tracking-[0.2em] text-muted-foreground">
              6-Month Triage Alert
            </p>
            <h3 className={cn("font-display text-2xl font-bold", toneText({ risk: result.risk }))}>{copy.title}</h3>
            <p className="max-w-2xl text-sm leading-relaxed text-foreground/90 md:text-base">{copy.message}</p>
            <span className="inline-flex items-center gap-1.5 rounded-md bg-background/50 px-2.5 py-1 font-mono text-[0.7rem] text-foreground">
              <CalendarClock className="size-3.5" /> {copy.action}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

const severity = (v: number) => (v >= HIGH_RISK_THRESHOLD ? "high" : v >= MODERATE_RISK_THRESHOLD ? "moderate" : "low");

function RadialGauge({
  label,
  short,
  value,
  replayKey,
  colorVar,
  delay,
}: {
  label: string;
  short: string;
  value: number;
  replayKey: string;
  colorVar: string;
  delay: number;
}) {
  const animated = useAnimatedNumber(value, replayKey);
  const r = 44;
  const c = 2 * Math.PI * r;
  const arc = c * 0.75;
  const offset = arc - (arc * animated) / 100;
  const sev = severity(value);

  return (
    <div
      className="glass-inset flex flex-col items-center p-5 transition-transform duration-300 animate-fade-in-up hover:-translate-y-1"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="relative size-36">
        <svg viewBox="0 0 100 100" className="size-full rotate-[135deg]">
          <circle cx="50" cy="50" r={r} fill="none" stroke="var(--muted)" strokeWidth="7" strokeDasharray={`${arc} ${c}`} strokeLinecap="round" />
          <circle
            cx="50"
            cy="50"
            r={r}
            fill="none"
            stroke={colorVar}
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray={`${arc} ${c}`}
            strokeDashoffset={offset}
            style={{ filter: `drop-shadow(0 0 6px ${colorVar})` }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-mono text-4xl font-bold tabular-nums">{Math.round(animated)}</span>
          <span className="font-mono text-[0.6rem] text-muted-foreground">% PROB</span>
        </div>
      </div>
      <p className="mt-1 font-display text-base font-semibold">{short}</p>
      <p className="text-center text-xs text-muted-foreground">{label}</p>
      <span
        className={cn(
          "mt-2 rounded-full px-2 py-0.5 font-mono text-[0.6rem] uppercase tracking-wider",
          sev === "high" && "bg-risk-high/15 text-risk-high",
          sev === "moderate" && "bg-risk-moderate/15 text-risk-moderate",
          sev === "low" && "bg-risk-low/15 text-risk-low",
        )}
      >
        {sev}
      </span>
    </div>
  );
}

function TrackBar({ label, value, colorVar, replayKey }: { label: string; value: number; colorVar: string; replayKey: string }) {
  const animated = useAnimatedNumber(value, replayKey);
  return (
    <div>
      <div className="mb-1 flex justify-between text-xs">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-mono tabular-nums">{Math.round(animated)}%</span>
      </div>
      <div className="relative h-2 overflow-hidden rounded-full bg-muted">
        <div className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${animated}%`, background: colorVar, boxShadow: `0 0 10px ${colorVar}` }} />
        <div className="absolute inset-y-0 w-px bg-risk-moderate/60" style={{ left: `${MODERATE_RISK_THRESHOLD}%` }} />
        <div className="absolute inset-y-0 w-px bg-risk-high/70" style={{ left: `${HIGH_RISK_THRESHOLD}%` }} />
      </div>
    </div>
  );
}

export function DiagnosticMatrix({ result }: { result: DiagnosticResult }) {
  const gauges = [
    { short: "DR", label: "Diabetic Retinopathy", value: result.dr, colorVar: "var(--chart-1)" },
    { short: "Glaucoma", label: "Glaucomatous Optic Neuropathy", value: result.glaucoma, colorVar: "var(--chart-2)" },
    { short: "AMD", label: "Age-Related Macular Degeneration", value: result.amd, colorVar: "var(--chart-3)" },
  ];

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <p className="font-mono text-[0.65rem] uppercase tracking-[0.2em] text-muted-foreground">
          Disease Probability Matrix
        </p>
        <p className="font-mono text-[0.65rem] text-muted-foreground">
          model confidence <span className="text-primary">{result.confidence.toFixed(1)}%</span>
        </p>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {gauges.map((g, i) => (
          <RadialGauge key={g.short} {...g} replayKey={result.id} delay={120 + i * 90} />
        ))}
      </div>
      <div className="mt-5 space-y-3">
        {gauges.map((g) => (
          <TrackBar key={g.short} label={g.label} value={g.value} colorVar={g.colorVar} replayKey={result.id} />
        ))}
        <div className="flex flex-wrap gap-4 pt-1 font-mono text-[0.6rem] text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-px bg-risk-moderate" /> Moderate ≥ {MODERATE_RISK_THRESHOLD}%
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-px bg-risk-high" /> High ≥ {HIGH_RISK_THRESHOLD}%
          </span>
        </div>
      </div>
    </div>
  );
}

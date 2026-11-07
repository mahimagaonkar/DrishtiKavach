import { cva } from "class-variance-authority";
import { AlertTriangle, CalendarClock, Loader2, ShieldAlert, ShieldCheck, Terminal } from "lucide-react";

import { Panel } from "@/components/retina/panel";
import { useAnimatedNumber } from "@/hooks/use-animated-number";
import { HIGH_RISK_THRESHOLD, MODERATE_RISK_THRESHOLD, RISK_COPY, type RiskLevel } from "@/lib/retina-data";
import { useRetina } from "@/lib/retina-store";
import { cn } from "@/lib/utils";

const banner = cva("relative overflow-hidden rounded-2xl border-2 p-5 animate-fade-in-down", {
  variants: {
    risk: {
      high: "border-risk-high bg-risk-high/10 [&]:animate-[fade-in-down_0.7s_cubic-bezier(0.22,1,0.36,1)_both,flash-border_1.1s_ease-in-out_infinite]",
      moderate:
        "border-risk-moderate bg-risk-moderate/10 [&]:animate-[fade-in-down_0.7s_cubic-bezier(0.22,1,0.36,1)_both,pulse-border_2.2s_ease-in-out_infinite]",
      low: "border-risk-low/70 bg-risk-low/10 [&]:animate-[fade-in-down_0.7s_cubic-bezier(0.22,1,0.36,1)_both,steady-glow_4s_ease-in-out_infinite]",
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

export function TriageBanner() {
  const { result } = useRetina();
  const Icon = ICON[result.risk];
  const copy = RISK_COPY[result.risk];

  return (
    <div key={result.id} className={banner({ risk: result.risk })} role="alert">
      <div className="flex items-start gap-4">
        <span className={cn("grid size-12 shrink-0 place-items-center rounded-xl bg-background/50", toneText({ risk: result.risk }))}>
          <Icon className="size-6" />
        </span>
        <div className="min-w-0 space-y-1.5">
          <p className="font-mono text-[0.65rem] uppercase tracking-[0.2em] text-muted-foreground">
            6-Month Triage Alert
          </p>
          <h3 className={cn("font-display text-xl font-bold", toneText({ risk: result.risk }))}>{copy.title}</h3>
          <p className="text-sm leading-relaxed text-foreground/90">{copy.message}</p>
          <span className="inline-flex items-center gap-1.5 rounded-md bg-background/50 px-2 py-1 font-mono text-[0.65rem] text-foreground">
            <CalendarClock className="size-3" /> {copy.action}
          </span>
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
}: {
  label: string;
  short: string;
  value: number;
  replayKey: string;
  colorVar: string;
}) {
  const animated = useAnimatedNumber(value, replayKey);
  const r = 44;
  const c = 2 * Math.PI * r;
  const arc = c * 0.75;
  const offset = arc - (arc * animated) / 100;
  const sev = severity(value);

  return (
    <div className="glass-inset flex flex-col items-center p-4 transition-transform duration-300 hover:-translate-y-1">
      <div className="relative size-32">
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
          <span className="font-mono text-3xl font-bold tabular-nums">{Math.round(animated)}</span>
          <span className="font-mono text-[0.6rem] text-muted-foreground">% PROB</span>
        </div>
      </div>
      <p className="mt-1 font-display text-sm font-semibold">{short}</p>
      <p className="text-center text-[0.7rem] leading-tight text-muted-foreground">{label}</p>
      <span className={cn("mt-2 font-mono text-[0.6rem] uppercase tracking-wider", toneText({ risk: sev }))}>
        ● {sev}
      </span>
    </div>
  );
}

export function DiagnosticMatrix() {
  const { result } = useRetina();
  const gauges = [
    { short: "DR", label: "Diabetic Retinopathy Probability", value: result.dr, colorVar: "var(--chart-1)" },
    { short: "Glaucoma", label: "Glaucoma Probability", value: result.glaucoma, colorVar: "var(--chart-2)" },
    { short: "AMD", label: "Age-Related Macular Degeneration", value: result.amd, colorVar: "var(--chart-3)" },
  ];

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <p className="font-mono text-[0.65rem] uppercase tracking-[0.2em] text-muted-foreground">
          Multi-Disease Diagnostic Matrix
        </p>
        <p className="font-mono text-[0.65rem] text-muted-foreground">
          conf. <span className="text-primary">{result.confidence.toFixed(1)}%</span>
        </p>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {gauges.map((g) => (
          <RadialGauge key={g.short} {...g} replayKey={result.id} />
        ))}
      </div>
      <div className="mt-4 space-y-2.5">
        {gauges.map((g) => (
          <TrackBar key={g.short} label={g.label} value={g.value} colorVar={g.colorVar} replayKey={result.id} />
        ))}
      </div>
    </div>
  );
}

function TrackBar({ label, value, colorVar, replayKey }: { label: string; value: number; colorVar: string; replayKey: string }) {
  const animated = useAnimatedNumber(value, replayKey);
  return (
    <div>
      <div className="mb-1 flex justify-between text-[0.7rem]">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-mono tabular-nums">{Math.round(animated)}%</span>
      </div>
      <div className="relative h-1.5 overflow-hidden rounded-full bg-muted">
        <div className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${animated}%`, background: colorVar, boxShadow: `0 0 10px ${colorVar}` }} />
        <div className="absolute inset-y-0 w-px bg-risk-moderate/60" style={{ left: `${MODERATE_RISK_THRESHOLD}%` }} />
        <div className="absolute inset-y-0 w-px bg-risk-high/70" style={{ left: `${HIGH_RISK_THRESHOLD}%` }} />
      </div>
    </div>
  );
}

export function ResultsTerminal({ className, delay }: { className?: string; delay?: number }) {
  const { running, patient } = useRetina();
  return (
    <Panel
      code="Panel B"
      title="Results Terminal"
      icon={Terminal}
      className={className}
      delay={delay}
      actions={
        <span className="font-mono text-[0.65rem] text-muted-foreground">
          {patient.id} · <span className="text-primary">OD</span>
        </span>
      }
    >
      <div className="relative space-y-5">
        <TriageBanner />
        <DiagnosticMatrix />
        {running && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 rounded-xl bg-background/70 backdrop-blur-sm animate-in fade-in">
            <span className="relative grid size-20 place-items-center">
              <span className="absolute inset-0 animate-ping rounded-full bg-primary/20" />
              <span className="absolute inset-2 rounded-full shadow-glow animate-glow-pulse" />
              <Loader2 className="size-9 animate-spin text-primary" />
            </span>
            <p className="font-display text-sm font-semibold">Running ensemble inference</p>
            <p className="font-mono text-[0.65rem] text-muted-foreground">EfficientNet-B7 · ViT-L · Grad-CAM</p>
          </div>
        )}
      </div>
    </Panel>
  );
}

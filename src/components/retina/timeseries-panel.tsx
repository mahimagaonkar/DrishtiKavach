import { useState } from "react";
import { CartesianGrid, Line, LineChart, XAxis, YAxis, ReferenceLine } from "recharts";
import { LineChart as LineIcon, TrendingDown, TrendingUp, Minus } from "lucide-react";

import { Panel } from "@/components/retina/panel";
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { HIGH_RISK_THRESHOLD } from "@/lib/retina-data";
import { useRetina } from "@/lib/retina-store";
import { cn } from "@/lib/utils";

const probConfig = {
  dr: { label: "Diabetic Retinopathy", color: "var(--chart-1)" },
  glaucoma: { label: "Glaucoma", color: "var(--chart-2)" },
  amd: { label: "AMD", color: "var(--chart-3)" },
} satisfies ChartConfig;

const vitalsConfig = {
  systolic: { label: "Systolic BP (mmHg)", color: "var(--chart-4)" },
  hba1c: { label: "HbA1c (%)", color: "var(--chart-5)" },
} satisfies ChartConfig;

function Delta({ label, from, to, unit = "pts" }: { label: string; from: number; to: number; unit?: string }) {
  const d = Math.round((to - from) * 10) / 10;
  const Icon = d > 0.5 ? TrendingUp : d < -0.5 ? TrendingDown : Minus;
  const tone = d > 5 ? "text-risk-high" : d > 0.5 ? "text-risk-moderate" : "text-risk-low";
  return (
    <div className="glass-inset flex items-center justify-between gap-3 px-4 py-3">
      <div>
        <p className="font-mono text-[0.6rem] uppercase tracking-wider text-muted-foreground">{label} · 12 mo</p>
        <p className="font-mono text-lg font-semibold">
          {from} → {to}
        </p>
      </div>
      <span className={cn("flex items-center gap-1 font-mono text-xs font-semibold", tone)}>
        <Icon className="size-4" />
        {d > 0 ? "+" : ""}
        {d} {unit}
      </span>
    </div>
  );
}

export function TimeSeriesPanel({ className, delay }: { className?: string; delay?: number }) {
  const { history, result, patient } = useRetina();
  const [view, setView] = useState<"prob" | "vitals">("prob");
  const first = history[0]!;
  const last = history[history.length - 1]!;
  const chartKey = `${result.id}-${view}`;

  return (
    <Panel
      code="Panel D"
      title="Long-Term Time-Series Tracker"
      icon={LineIcon}
      className={className}
      delay={delay}
      actions={
        <div className="glass-inset flex p-0.5 text-xs">
          {(
            [
              ["prob", "Disease probability"],
              ["vitals", "Vitals"],
            ] as const
          ).map(([v, label]) => (
            <button
              key={v}
              type="button"
              onClick={() => setView(v)}
              className={cn(
                "rounded-md px-3 py-1.5 font-medium text-muted-foreground transition-colors hover:text-foreground",
                view === v && "bg-primary/15 text-primary",
              )}
            >
              {label}
            </button>
          ))}
        </div>
      }
    >
      <div className="grid gap-5 lg:grid-cols-[1fr_16rem]">
        <div key={chartKey} className="animate-fade-in-up">
          {view === "prob" ? (
            <ChartContainer config={probConfig} className="aspect-auto h-[300px] w-full">
              <LineChart data={history} margin={{ top: 16, right: 16, left: -8, bottom: 0 }}>
                <CartesianGrid vertical={false} strokeDasharray="3 6" />
                <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={10} interval={0} padding={{ left: 40, right: 40 }} />
                <YAxis domain={[0, 100]} tickLine={false} axisLine={false} tickFormatter={(v) => `${v}%`} width={48} />
                <ReferenceLine y={HIGH_RISK_THRESHOLD} stroke="var(--risk-high)" strokeDasharray="4 4" strokeOpacity={0.6} label={{ value: "High-risk threshold", fill: "var(--risk-high)", fontSize: 10, position: "insideTopRight" }} />
                <ChartTooltip cursor={{ stroke: "var(--primary)", strokeOpacity: 0.3 }} content={<ChartTooltipContent indicator="line" />} />
                <ChartLegend content={<ChartLegendContent />} />
                {(Object.keys(probConfig) as Array<keyof typeof probConfig>).map((k) => (
                  <Line
                    key={k}
                    type="monotone"
                    dataKey={k}
                    stroke={`var(--color-${k})`}
                    strokeWidth={2.5}
                    dot={{ r: 5, strokeWidth: 2, fill: "var(--background)" }}
                    activeDot={{ r: 7 }}
                    animationDuration={1400}
                  />
                ))}
              </LineChart>
            </ChartContainer>
          ) : (
            <ChartContainer config={vitalsConfig} className="aspect-auto h-[300px] w-full">
              <LineChart data={history} margin={{ top: 16, right: 0, left: -8, bottom: 0 }}>
                <CartesianGrid vertical={false} strokeDasharray="3 6" />
                <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={10} interval={0} padding={{ left: 40, right: 40 }} />
                <YAxis yAxisId="bp" domain={[90, 200]} tickLine={false} axisLine={false} width={44} />
                <YAxis yAxisId="hb" orientation="right" domain={[4, 14]} tickLine={false} axisLine={false} width={36} />
                <ChartTooltip cursor={{ stroke: "var(--primary)", strokeOpacity: 0.3 }} content={<ChartTooltipContent indicator="line" />} />
                <ChartLegend content={<ChartLegendContent />} />
                <Line yAxisId="bp" type="monotone" dataKey="systolic" stroke="var(--color-systolic)" strokeWidth={2.5} dot={{ r: 5, strokeWidth: 2, fill: "var(--background)" }} animationDuration={1400} />
                <Line yAxisId="hb" type="monotone" dataKey="hba1c" stroke="var(--color-hba1c)" strokeWidth={2.5} dot={{ r: 5, strokeWidth: 2, fill: "var(--background)" }} animationDuration={1400} />
              </LineChart>
            </ChartContainer>
          )}
        </div>
        <div className="space-y-3">
          <p className="font-mono text-[0.65rem] uppercase tracking-[0.2em] text-muted-foreground">
            Progression · {patient.name}
          </p>
          <Delta label="DR probability" from={first.dr} to={last.dr} />
          <Delta label="Glaucoma" from={first.glaucoma} to={last.glaucoma} />
          <Delta label="HbA1c" from={first.hba1c} to={last.hba1c} unit="%" />
          <Delta label="Systolic BP" from={first.systolic} to={last.systolic} unit="mmHg" />
        </div>
      </div>
    </Panel>
  );
}

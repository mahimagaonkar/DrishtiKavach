import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";

import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { HIGH_RISK_THRESHOLD, MODERATE_RISK_THRESHOLD } from "@/lib/retina-data";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Settings · RetinaGuard" },
      { name: "description", content: "Configure RetinaGuard terminal preferences and review risk tier thresholds." },
      { property: "og:title", content: "Settings · RetinaGuard" },
      { property: "og:description", content: "Terminal preferences and risk tier thresholds for RetinaGuard." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SettingsPage,
});

const PREFS = [
  { id: "autorun", label: "Auto-run diagnostics after image upload", desc: "Start inference as soon as preprocessing finishes." },
  { id: "heatmap", label: "Show Grad-CAM overlay by default", desc: "Display the activation map alongside the source image." },
  { id: "alerts", label: "Audible alert for high-risk results", desc: "Play a tone when a critical triage alert is raised." },
  { id: "anon", label: "Anonymise patient names on screen", desc: "Show patient IDs only when sharing your screen." },
] as const;

function SettingsPage() {
  const [prefs, setPrefs] = useState<Record<string, boolean>>({ autorun: false, heatmap: true, alerts: true, anon: false });

  return (
    <div className="mx-auto max-w-3xl space-y-5 p-4 md:p-6">
      <div className="animate-fade-in-down">
        <p className="font-mono text-[0.65rem] uppercase tracking-[0.2em] text-primary">Configuration</p>
        <h1 className="mt-1 text-2xl font-bold">Settings</h1>
      </div>

      <section className="glass-panel divide-y animate-fade-in-up">
        {PREFS.map((p) => (
          <div key={p.id} className="flex items-center justify-between gap-6 px-5 py-4">
            <div>
              <Label htmlFor={p.id} className="text-sm font-medium">
                {p.label}
              </Label>
              <p className="mt-0.5 text-xs text-muted-foreground">{p.desc}</p>
            </div>
            <Switch id={p.id} checked={prefs[p.id] ?? false} onCheckedChange={(v) => setPrefs((s) => ({ ...s, [p.id]: v }))} />
          </div>
        ))}
      </section>

      <section className="glass-panel p-5 animate-fade-in-up" style={{ animationDelay: "100ms" }}>
        <h2 className="text-sm font-semibold">Risk tier thresholds</h2>
        <p className="mt-1 text-xs text-muted-foreground">Tier is set by the highest of the three disease probabilities.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="glass-inset border-risk-high/40 p-3">
            <p className="font-mono text-[0.65rem] uppercase text-risk-high">High</p>
            <p className="font-mono text-lg font-semibold">≥ {HIGH_RISK_THRESHOLD}%</p>
          </div>
          <div className="glass-inset border-risk-moderate/40 p-3">
            <p className="font-mono text-[0.65rem] uppercase text-risk-moderate">Moderate</p>
            <p className="font-mono text-lg font-semibold">
              {MODERATE_RISK_THRESHOLD}–{HIGH_RISK_THRESHOLD - 1}%
            </p>
          </div>
          <div className="glass-inset border-risk-low/40 p-3">
            <p className="font-mono text-[0.65rem] uppercase text-risk-low">Low</p>
            <p className="font-mono text-lg font-semibold">&lt; {MODERATE_RISK_THRESHOLD}%</p>
          </div>
        </div>
      </section>
    </div>
  );
}

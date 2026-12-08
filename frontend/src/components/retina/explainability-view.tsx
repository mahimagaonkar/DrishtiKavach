import { useState } from "react";
import * as SliderPrimitive from "@radix-ui/react-slider";
import { Flame } from "lucide-react";

import type { DiagnosticResult, Hotspot } from "@/lib/retina-data";

function HeatLayer({ hotspots, opacity, replayKey }: { hotspots: Hotspot[]; opacity: number; replayKey: string }) {
  return (
    <div
      key={replayKey}
      className="pointer-events-none absolute inset-0 overflow-hidden rounded-full animate-in fade-in duration-1000"
      style={{ opacity }}
    >
      <div className="absolute inset-0 bg-heat-cool/25" />
      {hotspots.map((h, i) => (
        <span
          key={i}
          className="absolute aspect-square rounded-full animate-heat-breathe"
          style={{
            left: `${h.x}%`,
            top: `${h.y}%`,
            width: `${h.r * 2.6}%`,
            animationDelay: `${i * 220}ms`,
            background: `radial-gradient(circle, color-mix(in oklab, var(--heat-hot) ${Math.round(h.intensity * 100)}%, transparent) 0%, color-mix(in oklab, var(--heat-warm) ${Math.round(h.intensity * 85)}%, transparent) 32%, color-mix(in oklab, var(--heat-cool) 35%, transparent) 58%, transparent 72%)`,
          }}
        />
      ))}
    </div>
  );
}

function regionName(h: Hotspot) {
  if (Math.hypot(h.x - 76, h.y - 45) < 8) return "Optic disc margin";
  if (Math.hypot(h.x - 40, h.y - 48) < 9) return "Macular region";
  const vert = h.y < 45 ? "Superior" : "Inferior";
  const horiz = h.x > 55 ? "nasal" : "temporal";
  return `${vert} ${horiz} arcade`;
}

function FundusFrame({ src, label, children }: { src: string; label: string; children?: React.ReactNode }) {
  return (
    <figure className="space-y-3">
      <div className="relative aspect-square overflow-hidden rounded-2xl bg-background ring-1 ring-border">
        <img src={src} alt={label} width={1024} height={1024} className="absolute inset-0 size-full rounded-full object-cover" />
        {children}
        <span className="pointer-events-none absolute inset-0 bg-grid opacity-40" />
      </div>
      <figcaption className="text-center font-mono text-[0.65rem] uppercase tracking-[0.16em] text-muted-foreground">
        {label}
      </figcaption>
    </figure>
  );
}

export function ExplainabilityView({ result, src }: { result: DiagnosticResult; src: string }) {
  const [opacity, setOpacity] = useState(0.8);
  const ranked = [...result.hotspots].sort((a, b) => b.intensity - a.intensity);
  const peak = ranked[0];

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_18rem]">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FundusFrame src={src} label="Source fundus · OD" />
        <FundusFrame src={src} label="Grad-CAM activation map">
          <HeatLayer hotspots={result.hotspots} opacity={opacity} replayKey={result.id} />
        </FundusFrame>
      </div>

      <div className="space-y-4">
        <div className="glass-inset space-y-3 p-4">
          <div className="flex items-center gap-3">
            <span className="font-mono text-[0.6rem] uppercase text-muted-foreground">Overlay</span>
            <SliderPrimitive.Root
              min={0.2}
              max={1}
              step={0.05}
              value={[opacity]}
              onValueChange={([v]) => setOpacity(v ?? 0.8)}
              className="relative flex h-4 flex-1 touch-none select-none items-center"
              aria-label="Heatmap opacity"
            >
              <SliderPrimitive.Track className="relative h-1 w-full grow overflow-hidden rounded-full bg-muted">
                <SliderPrimitive.Range className="absolute h-full bg-primary" />
              </SliderPrimitive.Track>
              <SliderPrimitive.Thumb className="block size-3.5 rounded-full border-2 border-primary bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" />
            </SliderPrimitive.Root>
            <span className="w-9 text-right font-mono text-[0.65rem]">{Math.round(opacity * 100)}%</span>
          </div>
          <div>
            <div className="h-1.5 rounded-full bg-gradient-heat" />
            <div className="mt-1 flex justify-between font-mono text-[0.6rem] text-muted-foreground">
              <span>Low activation</span>
              <span>Lesion focus</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="glass-inset px-3 py-2.5">
            <p className="font-mono text-[0.6rem] uppercase text-muted-foreground">Active foci</p>
            <p className="font-mono text-xl font-semibold">{result.hotspots.length}</p>
          </div>
          <div className="glass-inset px-3 py-2.5">
            <p className="flex items-center gap-1 font-mono text-[0.6rem] uppercase text-muted-foreground">
              <Flame className="size-3 text-heat-hot" /> Peak
            </p>
            <p className="font-mono text-xl font-semibold">{peak ? Math.round(peak.intensity * 100) : 0}%</p>
          </div>
        </div>

        <div key={result.id} className="space-y-1.5">
          <p className="font-mono text-[0.6rem] uppercase tracking-[0.16em] text-muted-foreground">Localised findings</p>
          {ranked.slice(0, 5).map((h, i) => (
            <div
              key={i}
              className="glass-inset flex items-center justify-between px-3 py-2 text-xs animate-fade-in-up"
              style={{ animationDelay: `${i * 80}ms` }}
            >
              <span className="text-foreground">{regionName(h)}</span>
              <span className="h-1.5 w-14 overflow-hidden rounded-full bg-muted">
                <span className="block h-full bg-gradient-heat" style={{ width: `${Math.round(h.intensity * 100)}%` }} />
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

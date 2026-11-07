import { useState } from "react";
import * as SliderPrimitive from "@radix-ui/react-slider";
import { Columns2, Flame, MousePointer2, ScanSearch } from "lucide-react";

import fundus from "@/assets/fundus.jpg";
import { Panel } from "@/components/retina/panel";
import type { Hotspot } from "@/lib/retina-data";
import { useRetina } from "@/lib/retina-store";
import { cn } from "@/lib/utils";

function HeatLayer({ hotspots, opacity, replayKey }: { hotspots: Hotspot[]; opacity: number; replayKey: string }) {
  return (
    <div key={replayKey} className="pointer-events-none absolute inset-0 overflow-hidden rounded-full animate-in fade-in duration-1000" style={{ opacity }}>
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
  const dx = h.x - 76;
  const dy = h.y - 45;
  if (Math.hypot(dx, dy) < 8) return "Optic disc margin";
  if (Math.hypot(h.x - 40, h.y - 48) < 9) return "Macular region";
  const vert = h.y < 45 ? "Superior" : "Inferior";
  const horiz = h.x > 55 ? "nasal" : "temporal";
  return `${vert} ${horiz} arcade`;
}

function FundusFrame({ src, label, children, onHover }: { src: string; label: string; children?: React.ReactNode; onHover?: (v: boolean) => void }) {
  return (
    <figure className="space-y-2" onMouseEnter={() => onHover?.(true)} onMouseLeave={() => onHover?.(false)}>
      <div className="relative aspect-square overflow-hidden rounded-xl bg-background ring-1 ring-border">
        <img src={src} alt={label} width={1024} height={1024} className="absolute inset-0 size-full rounded-full object-cover" />
        {children}
        <span className="pointer-events-none absolute inset-0 bg-grid opacity-40" />
      </div>
      <figcaption className="text-center font-mono text-[0.6rem] uppercase tracking-[0.16em] text-muted-foreground">{label}</figcaption>
    </figure>
  );
}

export function HeatmapPanel({ className, delay }: { className?: string; delay?: number }) {
  const { result, upload, running } = useRetina();
  const [mode, setMode] = useState<"split" | "hover">("split");
  const [opacity, setOpacity] = useState(0.8);
  const [hovering, setHovering] = useState(false);
  const src = upload.status === "ready" ? upload.url : fundus;
  const peak = [...result.hotspots].sort((a, b) => b.intensity - a.intensity)[0];

  return (
    <Panel
      code="Panel C"
      title="Grad-CAM Spatial Explainability Engine"
      icon={ScanSearch}
      className={className}
      delay={delay}
      actions={
        <div className="glass-inset flex p-0.5">
          {(
            [
              ["split", Columns2, "Side by side"],
              ["hover", MousePointer2, "Hover toggle"],
            ] as const
          ).map(([m, Icon, label]) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              aria-label={label}
              title={label}
              className={cn(
                "grid size-7 place-items-center rounded-md text-muted-foreground transition-colors hover:text-foreground",
                mode === m && "bg-primary/15 text-primary",
              )}
            >
              <Icon className="size-3.5" />
            </button>
          ))}
        </div>
      }
    >
      {mode === "split" ? (
        <div className="grid grid-cols-2 gap-3">
          <FundusFrame src={src} label="Source fundus · OD" />
          <FundusFrame src={src} label="Grad-CAM overlay">
            <HeatLayer hotspots={result.hotspots} opacity={opacity} replayKey={result.id} />
            {running && <span className="absolute inset-x-0 h-12 scanline animate-scan" />}
          </FundusFrame>
        </div>
      ) : (
        <div className="mx-auto w-full max-w-xs">
          <FundusFrame src={src} label={hovering ? "Grad-CAM overlay" : "Hover to reveal activation map"} onHover={setHovering}>
            <div className={cn("transition-opacity duration-500", hovering ? "opacity-100" : "opacity-0")}>
              <HeatLayer hotspots={result.hotspots} opacity={opacity} replayKey={result.id} />
            </div>
            {running && <span className="absolute inset-x-0 h-12 scanline animate-scan" />}
          </FundusFrame>
        </div>
      )}

      <div className="mt-4 space-y-3">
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
            <span>Microaneurysm focus</span>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div className="glass-inset px-3 py-2">
            <p className="font-mono text-[0.6rem] uppercase text-muted-foreground">Active foci</p>
            <p className="font-mono text-lg font-semibold">{result.hotspots.length}</p>
          </div>
          <div className="glass-inset px-3 py-2">
            <p className="flex items-center gap-1 font-mono text-[0.6rem] uppercase text-muted-foreground">
              <Flame className="size-3 text-heat-hot" /> Peak intensity
            </p>
            <p className="font-mono text-lg font-semibold">{peak ? Math.round(peak.intensity * 100) : 0}%</p>
          </div>
        </div>
        <div key={result.id} className="space-y-1.5">
          <p className="font-mono text-[0.6rem] uppercase tracking-[0.16em] text-muted-foreground">Localised findings</p>
          {[...result.hotspots]
            .sort((a, b) => b.intensity - a.intensity)
            .slice(0, 4)
            .map((h, i) => (
              <div
                key={i}
                className="glass-inset flex items-center justify-between px-3 py-2 text-xs animate-fade-in-up"
                style={{ animationDelay: `${i * 80}ms` }}
              >
                <span className="text-foreground">{regionName(h)}</span>
                <span className="flex items-center gap-2 font-mono text-[0.65rem] text-muted-foreground">
                  ({h.x}, {h.y})
                  <span className="h-1.5 w-12 overflow-hidden rounded-full bg-muted">
                    <span className="block h-full bg-gradient-heat" style={{ width: `${Math.round(h.intensity * 100)}%` }} />
                  </span>
                </span>
              </div>
            ))}
        </div>
      </div>
    </Panel>
  );
}

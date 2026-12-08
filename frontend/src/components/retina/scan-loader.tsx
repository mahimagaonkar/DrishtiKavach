import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Check, Loader2 } from "lucide-react";

import { SCAN_DURATION_MS } from "@/lib/retina-data";
import { cn } from "@/lib/utils";

const STAGES = [
  "Normalising illumination & contrast",
  "Segmenting retinal vasculature",
  "Running ensemble neural inference",
  "Generating Grad-CAM activation map",
] as const;

/** Full-screen scanning sequence shown while diagnostics run. */
export function ScanLoader({ src, patientLabel }: { src: string; patientLabel: string }) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / SCAN_DURATION_MS);
      setProgress(t);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  const stage = Math.min(STAGES.length - 1, Math.floor(progress * STAGES.length));
  const pct = Math.round(progress * 100);

  return createPortal(
    <div
      role="status"
      aria-live="polite"
      aria-label="Running AI diagnostics"
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-hidden bg-background/95 backdrop-blur-xl animate-in fade-in duration-300"
    >
      <div className="pointer-events-none absolute inset-0 bg-grid opacity-60" />
      <div className="pointer-events-none absolute inset-x-0 h-40 scanline opacity-30 animate-scan" />

      <div className="relative flex w-full max-w-lg flex-col items-center gap-8 px-6">
        <div className="relative size-72 sm:size-80">
          {/* orbit rings */}
          <span className="absolute inset-0 rounded-full border border-dashed border-primary/40 animate-orbit" />
          <span className="absolute inset-4 rounded-full border-2 border-primary/20 border-t-primary animate-orbit-reverse" />
          <span className="absolute inset-0 animate-orbit">
            <span className="absolute left-1/2 top-0 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary shadow-glow" />
          </span>

          {/* fundus with radar sweep */}
          <div className="absolute inset-9 overflow-hidden rounded-full ring-1 ring-primary/40 shadow-glow">
            <img src={src} alt="" className="size-full object-cover opacity-80" />
            <span className="absolute inset-0 rounded-full radar-sweep animate-radar" />
            <span className="absolute inset-x-0 h-10 scanline animate-scan-fast" />
            <span className="absolute inset-y-0 left-1/2 w-px bg-primary/40" />
            <span className="absolute inset-x-0 top-1/2 h-px bg-primary/40" />
          </div>

          {/* corner brackets */}
          {["left-0 top-0 border-l-2 border-t-2", "right-0 top-0 border-r-2 border-t-2", "bottom-0 left-0 border-b-2 border-l-2", "bottom-0 right-0 border-b-2 border-r-2"].map((c) => (
            <span key={c} className={cn("absolute size-6 border-primary", c)} />
          ))}

          <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 rounded-md bg-background px-2 py-0.5 font-mono text-sm font-semibold tabular-nums text-primary">
            {pct}%
          </span>
        </div>

        <div className="w-full space-y-4 text-center">
          <div>
            <p className="font-mono text-[0.65rem] uppercase tracking-[0.25em] text-primary">
              Scanning · {patientLabel}
            </p>
            <h2 className="mt-2 font-display text-2xl font-bold">Running AI diagnostics</h2>
          </div>

          <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-gradient-primary shadow-glow" style={{ width: `${pct}%` }} />
          </div>

          <ul className="space-y-1.5 text-left">
            {STAGES.map((s, i) => (
              <li
                key={s}
                className={cn(
                  "flex items-center gap-2.5 font-mono text-xs transition-colors duration-300",
                  i < stage && "text-risk-low",
                  i === stage && "text-foreground",
                  i > stage && "text-muted-foreground/60",
                )}
              >
                {i < stage ? (
                  <Check className="size-3.5" />
                ) : i === stage ? (
                  <Loader2 className="size-3.5 animate-spin text-primary" />
                ) : (
                  <span className="size-3.5 rounded-full border border-current" />
                )}
                {s}
                {i === stage && <span className="animate-blink text-primary">_</span>}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>,
    document.body,
  );
}

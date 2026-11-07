import { ScanEye } from "lucide-react";

export function Brand({ subtitle = "Clinical AI Terminal" }: { subtitle?: string }) {
  return (
    <span className="flex items-center gap-3">
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-gradient-primary text-primary-foreground shadow-glow">
        <ScanEye className="size-5" />
      </span>
      <span className="leading-tight">
        <span className="block font-display text-base font-bold tracking-tight">
          Retina<span className="text-primary">Guard</span>
        </span>
        <span className="block font-mono text-[0.6rem] uppercase tracking-[0.18em] text-muted-foreground">{subtitle}</span>
      </span>
    </span>
  );
}

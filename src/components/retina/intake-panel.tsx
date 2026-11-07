import { useRef, useState, type DragEvent } from "react";
import * as SliderPrimitive from "@radix-ui/react-slider";
import { Brain, CheckCircle2, Gauge, HeartPulse, ImageUp, Loader2, Droplet, UserRound, X } from "lucide-react";

import { Panel } from "@/components/retina/panel";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PATIENTS, patientOptionLabel } from "@/lib/retina-data";
import { useRetina } from "@/lib/retina-store";
import { cn } from "@/lib/utils";

function hba1cBand(v: number) {
  if (v < 5.7) return { label: "Normal", cls: "text-risk-low" };
  if (v < 6.5) return { label: "Pre-diabetic", cls: "text-risk-moderate" };
  if (v < 9) return { label: "Diabetic", cls: "text-risk-moderate" };
  return { label: "Poorly controlled", cls: "text-risk-high" };
}

function bpBand(v: number) {
  if (v < 120) return { label: "Normal", cls: "text-risk-low" };
  if (v < 140) return { label: "Elevated", cls: "text-risk-moderate" };
  return { label: "Hypertensive", cls: "text-risk-high" };
}

export function IntakePanel({ className, delay }: { className?: string; delay?: number }) {
  const { patient, vitals, setVitals, selectPatient, upload, uploadImage, clearImage, running, runDiagnostics } =
    useRetina();
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const hb = hba1cBand(vitals.hba1c);
  const bp = bpBand(vitals.systolic);

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) uploadImage(file);
  };

  return (
    <Panel code="Panel A" title="Patient Profile & Intake" icon={UserRound} className={className} delay={delay}>
      <div className="space-y-5">
        <div className="space-y-2">
          <Label className="font-mono text-[0.65rem] uppercase tracking-[0.16em] text-muted-foreground">
            Active Patient Selector
          </Label>
          <Select value={patient.id} onValueChange={selectPatient}>
            <SelectTrigger className="h-11 glass-inset text-left" aria-label="Active Patient Selector">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PATIENTS.map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  {patientOptionLabel(p)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Systolic BP */}
        <div className="glass-inset group p-4 transition-colors focus-within:border-primary/50">
          <div className="mb-2 flex items-center justify-between">
            <Label htmlFor="sbp" className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
              <HeartPulse className="size-4 text-chart-4" /> Systolic Blood Pressure
            </Label>
            <span className={cn("font-mono text-[0.65rem] uppercase", bp.cls)}>{bp.label}</span>
          </div>
          <div className="flex items-baseline gap-2">
            <input
              id="sbp"
              type="number"
              min={70}
              max={240}
              value={vitals.systolic}
              onChange={(e) => setVitals({ systolic: Number(e.target.value) || 0 })}
              className="w-full bg-transparent font-mono text-3xl font-semibold text-foreground outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
            />
            <span className="font-mono text-xs text-muted-foreground">mmHg</span>
          </div>
        </div>

        {/* HbA1c */}
        <div className="glass-inset p-4">
          <div className="mb-3 flex items-center justify-between">
            <Label className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
              <Droplet className="size-4 text-chart-2" /> HbA1c Level
            </Label>
            <span className={cn("font-mono text-[0.65rem] uppercase", hb.cls)}>{hb.label}</span>
          </div>
          <p className="mb-3 font-mono text-3xl font-semibold">
            {vitals.hba1c.toFixed(1)}
            <span className="ml-1 text-xs text-muted-foreground">%</span>
          </p>
          <SliderPrimitive.Root
            min={4}
            max={14}
            step={0.1}
            value={[vitals.hba1c]}
            onValueChange={([v]) => setVitals({ hba1c: v ?? 4 })}
            className="relative flex h-5 w-full touch-none select-none items-center"
            aria-label="HbA1c level"
          >
            <SliderPrimitive.Track className="relative h-2 w-full grow overflow-hidden rounded-full bg-muted">
              <SliderPrimitive.Range className="absolute h-full bg-gradient-heat" />
            </SliderPrimitive.Track>
            <SliderPrimitive.Thumb className="block size-5 cursor-grab rounded-full border-2 border-primary bg-background shadow-glow transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing" />
          </SliderPrimitive.Root>
          <div className="mt-2 flex justify-between font-mono text-[0.6rem] text-muted-foreground">
            <span>4.0</span>
            <span>6.5</span>
            <span>9.0</span>
            <span>14.0</span>
          </div>
        </div>

        {/* Drop zone */}
        <div>
          <Label className="mb-2 block font-mono text-[0.65rem] uppercase tracking-[0.16em] text-muted-foreground">
            New Fundus Image
          </Label>
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) uploadImage(f);
              e.target.value = "";
            }}
          />
          {upload.status === "ready" ? (
            <div className="glass-inset flex items-center gap-3 p-3 animate-fade-in-up">
              <img src={upload.url} alt="Uploaded fundus" className="size-14 rounded-lg object-cover ring-1 ring-primary/30" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{upload.name}</p>
                <p className="flex items-center gap-1 font-mono text-[0.65rem] text-risk-low">
                  <CheckCircle2 className="size-3" /> Preprocessed · {upload.sizeKb} KB
                </p>
              </div>
              <Button variant="ghost" size="icon" onClick={clearImage} aria-label="Remove image">
                <X />
              </Button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={onDrop}
              disabled={upload.status === "processing"}
              className={cn(
                "relative flex w-full flex-col items-center justify-center gap-2 overflow-hidden rounded-xl border-2 border-dashed border-border bg-muted/30 px-4 py-6 text-center transition-colors hover:border-primary/50 hover:bg-primary/5",
                dragging && "animate-drop-pulse border-primary bg-primary/10",
              )}
            >
              {upload.status === "processing" ? (
                <>
                  <span className="absolute inset-x-0 h-10 scanline animate-scan" />
                  <Loader2 className="size-7 animate-spin text-primary" />
                  <p className="text-sm font-medium">Preprocessing {upload.name}…</p>
                  <p className="font-mono text-[0.65rem] text-muted-foreground">CLAHE · vessel enhancement · crop</p>
                </>
              ) : (
                <>
                  <span className="grid size-11 place-items-center rounded-full bg-primary/10 text-primary ring-1 ring-primary/25">
                    <ImageUp className="size-5" />
                  </span>
                  <p className="text-sm font-medium">{dragging ? "Release to upload" : "Drop fundus image or browse"}</p>
                  <p className="font-mono text-[0.65rem] text-muted-foreground">JPG / PNG · up to 20 MB</p>
                </>
              )}
            </button>
          )}
        </div>

        <Button
          variant="glow"
          size="xl"
          className="w-full whitespace-normal"
          data-running={running}
          disabled={running}
          onClick={runDiagnostics}
        >
          {running ? <Loader2 className="animate-spin" /> : <Brain />}
          {running ? "Running neural inference…" : "Execute AI Diagnostics & Risk Assessment"}
        </Button>
        <p className="flex items-center justify-center gap-1.5 font-mono text-[0.6rem] text-muted-foreground">
          <Gauge className="size-3" /> Simulated outputs · not for clinical use
        </p>
      </div>
    </Panel>
  );
}

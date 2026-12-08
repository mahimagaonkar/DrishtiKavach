import { useRef, useState, type DragEvent } from "react";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Brain, CheckCircle2, Database, FileText, ImageUp, Loader2, RefreshCw, X } from "lucide-react";

import fundus from "@/assets/fundus.jpg";
import { RiskBadge } from "@/components/retina/risk-badge";
import { ScanLoader } from "@/components/retina/scan-loader";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { initials, type Patient } from "@/lib/retina-data";
import { useRetina } from "@/lib/retina-store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_clinic/scan/$patientId")({
  head: () => ({
    meta: [
      { title: "Scanner Deck · RetinaGuard" },
      { name: "description", content: "Upload a fundus photograph and run AI retinal diagnostics for the selected patient." },
      { property: "og:title", content: "Scanner Deck · RetinaGuard" },
      { property: "og:description", content: "Drop in a fundus image and run AI screening for DR, glaucoma and AMD." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ScannerPage,
});

function MissingPatient({ id }: { id: string }) {
  return (
    <div className="mx-auto max-w-md px-4 py-20 text-center">
      <h1 className="text-xl font-bold">Patient {id} not found</h1>
      <p className="mt-2 text-sm text-muted-foreground">Search again from the patient hub.</p>
      <Button asChild variant="glass" className="mt-6">
        <Link to="/hub">
          <ArrowLeft /> Back to patient search
        </Link>
      </Button>
    </div>
  );
}

function HistoryFact({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="glass-inset px-3 py-2.5">
      <p className="font-mono text-[0.6rem] uppercase text-muted-foreground">{label}</p>
      <p className="font-mono text-base font-semibold">{value}</p>
      {note && <p className="text-[0.65rem] text-muted-foreground">{note}</p>}
    </div>
  );
}

function ProfileCard({ patient }: { patient: Patient }) {
  const { setConditions } = useRetina();
  const v = patient.vitals;

  return (
    <aside className="glass-panel space-y-5 p-5">
      <div className="flex items-center gap-4">
        <span className="grid size-14 shrink-0 place-items-center rounded-full bg-accent font-display text-lg font-semibold ring-1 ring-primary/30">
          {initials(patient.name)}
        </span>
        <div className="min-w-0">
          <h2 className="truncate text-lg font-semibold">{patient.name}</h2>
          <p className="font-mono text-xs text-muted-foreground">
            {patient.id} · {patient.age} yrs · {patient.sex === "F" ? "Female" : "Male"}
          </p>
          <p className="mt-1 text-xs text-primary">{patient.caseLabel}</p>
        </div>
      </div>

      <div className="space-y-3 border-t pt-4">
        <p className="flex items-center gap-2 font-mono text-[0.65rem] uppercase tracking-[0.16em] text-muted-foreground">
          {v ? <Database className="size-3.5 text-primary" /> : <FileText className="size-3.5 text-primary" />}
          Medical history
        </p>

        {v ? (
          <>
            <div className="grid grid-cols-2 gap-2">
              <HistoryFact label="HbA1c" value={`${v.hba1c.toFixed(1)}%`} />
              <HistoryFact label="Systolic BP" value={`${v.systolic} mmHg`} />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {patient.conditions.diabetes && (
                <span className="rounded-full bg-muted px-2.5 py-1 text-xs">
                  Type 2 diabetes{patient.diabetesYears ? ` · ${patient.diabetesYears} yrs` : ""}
                </span>
              )}
              {patient.conditions.hypertension && <span className="rounded-full bg-muted px-2.5 py-1 text-xs">Hypertension</span>}
            </div>
            <p className="text-[0.7rem] text-muted-foreground">Pulled automatically from the patient's records.</p>
          </>
        ) : (
          <>
            <p className="text-xs text-muted-foreground">No lab results on file yet. Tick anything the patient already has.</p>
            {(
              [
                ["diabetes", "Known Diabetes"],
                ["hypertension", "Known Hypertension"],
              ] as const
            ).map(([key, label]) => (
              <label
                key={key}
                htmlFor={`cond-${key}`}
                className={cn(
                  "glass-inset flex cursor-pointer items-center gap-3 px-3 py-3 transition-colors hover:border-primary/40",
                  patient.conditions[key] && "border-primary/50 bg-primary/5",
                )}
              >
                <Checkbox
                  id={`cond-${key}`}
                  checked={patient.conditions[key]}
                  onCheckedChange={(c) => setConditions(patient.id, { [key]: c === true })}
                  className="size-5"
                />
                <span className="text-sm font-medium">{label}</span>
              </label>
            ))}
          </>
        )}
      </div>

      {patient.result && (
        <div className="flex items-center justify-between border-t pt-4">
          <span className="font-mono text-[0.65rem] uppercase tracking-[0.16em] text-muted-foreground">Last assessment</span>
          <RiskBadge risk={patient.result.risk} />
        </div>
      )}
    </aside>
  );
}

function ScannerPage() {
  const { patientId } = Route.useParams();
  const { findPatient, scans, uploadImage, loadSampleImage, clearImage, running, runDiagnostics } = useRetina();
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const patient = findPatient(patientId);
  const scan = scans[patientId];

  if (!patient) return <MissingPatient id={patientId} />;

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith("image/")) uploadImage(patient.id, file);
  };

  const execute = async () => {
    await runDiagnostics(patient.id);
    navigate({ to: "/report/$patientId", params: { patientId: patient.id }, search: { tab: "summary" } });
  };

  const ready = scan?.status === "ready";

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 md:px-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Link to="/hub" className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-primary">
            <ArrowLeft className="size-3.5" /> Patient search
          </Link>
          <p className="mt-3 font-mono text-[0.65rem] uppercase tracking-[0.2em] text-primary">Step 3 · Scanner deck</p>
          <h1 className="mt-1 text-2xl font-bold md:text-3xl">Capture fundus image</h1>
        </div>
        {patient.result && (
          <Button asChild variant="glass" size="sm">
            <Link to="/report/$patientId" params={{ patientId: patient.id }} search={{ tab: "summary" }}>
              View last report
            </Link>
          </Button>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-[22rem_1fr]">
        <ProfileCard patient={patient} />

        <section className="glass-panel flex flex-col gap-5 p-5">
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) uploadImage(patient.id, f);
              e.target.value = "";
            }}
          />

          {ready ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-5 rounded-2xl border border-primary/30 bg-primary/5 p-6 animate-fade-in-up">
              <div className="relative size-60">
                <span className="absolute -inset-3 rounded-full border border-dashed border-primary/40 animate-orbit" />
                <img src={scan.url} alt="Uploaded fundus" className="size-full rounded-full object-cover ring-2 ring-primary/40 shadow-glow" />
              </div>
              <div className="text-center">
                <p className="font-medium">{scan.name}</p>
                <p className="mt-1 flex items-center justify-center gap-1.5 font-mono text-xs text-risk-low">
                  <CheckCircle2 className="size-3.5" /> Preprocessed · {scan.sizeKb} KB · ready for inference
                </p>
              </div>
              <div className="flex gap-2">
                <Button variant="glass" size="sm" onClick={() => inputRef.current?.click()}>
                  <RefreshCw /> Replace
                </Button>
                <Button variant="ghost" size="sm" onClick={() => clearImage(patient.id)}>
                  <X /> Remove
                </Button>
              </div>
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
              disabled={scan?.status === "processing"}
              className={cn(
                "relative flex min-h-[22rem] flex-1 flex-col items-center justify-center gap-3 overflow-hidden rounded-2xl border-2 border-dashed border-border bg-muted/30 px-6 py-10 text-center transition-all duration-300 hover:border-primary/50 hover:bg-primary/5",
                dragging && "animate-drop-pulse border-primary bg-primary/10",
              )}
            >
              {scan?.status === "processing" ? (
                <>
                  <span className="absolute inset-x-0 h-16 scanline animate-scan" />
                  <Loader2 className="size-10 animate-spin text-primary" />
                  <p className="text-base font-medium">Preprocessing {scan.name}…</p>
                  <p className="font-mono text-xs text-muted-foreground">Contrast normalisation · vessel enhancement · crop</p>
                </>
              ) : (
                <>
                  <span className="grid size-16 place-items-center rounded-full bg-primary/10 text-primary ring-1 ring-primary/25">
                    <ImageUp className="size-7" />
                  </span>
                  <p className="text-lg font-semibold">{dragging ? "Release to upload" : "Drag & drop the fundus image here"}</p>
                  <p className="text-sm text-muted-foreground">or click to browse your files</p>
                  <p className="font-mono text-[0.65rem] text-muted-foreground">JPG / PNG · up to 20 MB</p>
                </>
              )}
            </button>
          )}

          {!scan && (
            <button
              type="button"
              onClick={() => loadSampleImage(patient.id)}
              className="self-center font-mono text-[0.7rem] text-muted-foreground underline-offset-4 hover:text-primary hover:underline"
            >
              No image to hand? Use a sample fundus photo
            </button>
          )}

          <Button variant="glow" size="xl" className="w-full" disabled={!ready || running} data-running={running} onClick={execute}>
            {running ? <Loader2 className="animate-spin" /> : <Brain />}
            Execute AI Diagnostics
          </Button>
          {!ready && <p className="-mt-2 text-center text-xs text-muted-foreground">Add a fundus image to enable diagnostics.</p>}
        </section>
      </div>

      {running && <ScanLoader src={scan?.status === "ready" ? scan.url : fundus} patientLabel={`${patient.name} · ${patient.id}`} />}
    </div>
  );
}

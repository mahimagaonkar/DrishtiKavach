import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Gauge, LineChart, ScanEye, ScanSearch, Search } from "lucide-react";

import fundus from "@/assets/fundus.jpg";
import { ExplainabilityView } from "@/components/retina/explainability-view";
import { ProgressView } from "@/components/retina/progress-view";
import { RiskBadge } from "@/components/retina/risk-badge";
import { DiagnosticMatrix, TriageBanner } from "@/components/retina/risk-summary";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useRetina } from "@/lib/retina-store";

const TABS = ["summary", "imaging", "progress"] as const;
type ReportTab = (typeof TABS)[number];

export const Route = createFileRoute("/_clinic/report/$patientId")({
  validateSearch: (search: Record<string, unknown>): { tab?: ReportTab } => {
    const t = search["tab"];
    return TABS.includes(t as ReportTab) ? { tab: t as ReportTab } : {};
  },
  head: () => ({
    meta: [
      { title: "Clinical Report · RetinaGuard" },
      { name: "description", content: "6-month triage alert, disease probabilities, Grad-CAM heatmap and long-term progress for a patient." },
      { property: "og:title", content: "Clinical Report · RetinaGuard" },
      { property: "og:description", content: "AI retinal screening report with risk alert, explainability heatmap and progression graph." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ReportPage,
});

const TAB_META: Record<ReportTab, { label: string; hint: string; icon: typeof Gauge }> = {
  summary: { label: "Risk & probabilities", hint: "Alert banner · DR / Glaucoma / AMD", icon: Gauge },
  imaging: { label: "Fundus vs Grad-CAM", hint: "Side-by-side explainability", icon: ScanSearch },
  progress: { label: "Long-term progress", hint: "Historical trend graph", icon: LineChart },
};

function ReportPage() {
  const { patientId } = Route.useParams();
  const { tab = "summary" } = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const { findPatient, scans } = useRetina();
  const patient = findPatient(patientId);
  const scan = scans[patientId];
  const src = scan?.status === "ready" ? scan.url : fundus;

  if (!patient || !patient.result) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <h1 className="text-xl font-bold">No report yet</h1>
        <p className="mt-2 text-sm text-muted-foreground">Run a scan for this patient to create their clinical report.</p>
        <Button asChild variant="glow" className="mt-6">
          {patient ? (
            <Link to="/scan/$patientId" params={{ patientId: patient.id }}>
              <ScanEye /> Open scanner
            </Link>
          ) : (
            <Link to="/hub">
              <Search /> Find a patient
            </Link>
          )}
        </Button>
      </div>
    );
  }

  const { result } = patient;
  const assessed = result.assessedAt
    ? new Date(result.assessedAt).toLocaleString(undefined, { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })
    : "Previous visit on file";

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 md:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[0.65rem] uppercase tracking-[0.2em] text-primary">Step 4 · Clinical report</p>
          <h1 className="mt-1 text-2xl font-bold md:text-3xl">{patient.name}</h1>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs text-muted-foreground">
            <span>{patient.id}</span>
            <span>
              {patient.age} yrs · {patient.sex === "F" ? "Female" : "Male"}
            </span>
            <span>Assessed {assessed}</span>
            <RiskBadge risk={result.risk} />
          </p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="ghost" size="sm">
            <Link to="/hub">
              <ArrowLeft /> Next patient
            </Link>
          </Button>
          <Button asChild variant="glass" size="sm">
            <Link to="/scan/$patientId" params={{ patientId: patient.id }}>
              <ScanEye /> New scan
            </Link>
          </Button>
        </div>
      </div>

      <Tabs value={tab} onValueChange={(v) => navigate({ search: { tab: v as ReportTab }, replace: true, resetScroll: false })}>
        <TabsList className="grid h-auto w-full grid-cols-3 gap-2 bg-transparent p-0">
          {TABS.map((t, i) => {
            const m = TAB_META[t];
            return (
              <TabsTrigger
                key={t}
                value={t}
                className="glass-inset group flex h-auto flex-col items-start gap-1 whitespace-normal px-4 py-3 text-left transition-all duration-300 hover:border-primary/30 data-[state=active]:border-primary/60 data-[state=active]:bg-primary/10 data-[state=active]:shadow-glow"
              >
                <span className="flex items-center gap-2 text-sm font-semibold text-foreground">
                  <span className="grid size-6 place-items-center rounded-md bg-muted font-mono text-[0.65rem] group-data-[state=active]:bg-primary group-data-[state=active]:text-primary-foreground">
                    {i + 1}
                  </span>
                  <m.icon className="hidden size-4 text-primary sm:block" />
                  {m.label}
                </span>
                <span className="hidden text-xs font-normal text-muted-foreground md:block">{m.hint}</span>
              </TabsTrigger>
            );
          })}
        </TabsList>

        <div className="glass-panel mt-4 p-5 md:p-7">
          <TabsContent value="summary" className="mt-0 space-y-7 animate-tab-in">
            <TriageBanner result={result} />
            <DiagnosticMatrix result={result} />
          </TabsContent>
          <TabsContent value="imaging" className="mt-0 animate-tab-in">
            <ExplainabilityView result={result} src={src} />
          </TabsContent>
          <TabsContent value="progress" className="mt-0 animate-tab-in">
            <ProgressView patient={patient} />
          </TabsContent>
        </div>
      </Tabs>

      <p className="text-center font-mono text-[0.6rem] text-muted-foreground">Simulated outputs · not for clinical use</p>
    </div>
  );
}

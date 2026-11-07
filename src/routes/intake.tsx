import { createFileRoute } from "@tanstack/react-router";

import { IntakePanel } from "@/components/retina/intake-panel";
import { ResultsTerminal } from "@/components/retina/results-terminal";

export const Route = createFileRoute("/intake")({
  head: () => ({
    meta: [
      { title: "Patient Intake · RetinaGuard" },
      { name: "description", content: "Record vitals, upload a new fundus image and run AI retinal diagnostics." },
      { property: "og:title", content: "Patient Intake · RetinaGuard" },
      { property: "og:description", content: "Capture blood pressure, HbA1c and fundus imaging for AI risk assessment." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: IntakePage,
});

function IntakePage() {
  return (
    <div className="mx-auto max-w-6xl space-y-5 p-4 md:p-6">
      <div className="animate-fade-in-down">
        <p className="font-mono text-[0.65rem] uppercase tracking-[0.2em] text-primary">Intake workflow</p>
        <h1 className="mt-1 text-2xl font-bold">Patient Intake</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Select a patient, capture vitals and a fundus image, then run the assessment.
        </p>
      </div>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,26rem)_1fr]">
        <IntakePanel />
        <ResultsTerminal delay={100} />
      </div>
    </div>
  );
}

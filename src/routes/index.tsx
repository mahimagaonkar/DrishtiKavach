import { createFileRoute } from "@tanstack/react-router";

import { HeatmapPanel } from "@/components/retina/heatmap-panel";
import { IntakePanel } from "@/components/retina/intake-panel";
import { ResultsTerminal } from "@/components/retina/results-terminal";
import { TimeSeriesPanel } from "@/components/retina/timeseries-panel";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Dashboard · RetinaGuard Clinical Risk Terminal" },
      {
        name: "description",
        content:
          "Live retinal diagnostics: 6-month triage alerts, DR / glaucoma / AMD probabilities, Grad-CAM heatmaps and progression tracking.",
      },
      { property: "og:title", content: "Dashboard · RetinaGuard Clinical Risk Terminal" },
      {
        property: "og:description",
        content: "6-month retinal risk triage, multi-disease probabilities and Grad-CAM explainability in one terminal.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  return (
    <div className="mx-auto grid max-w-[1700px] gap-5 p-4 md:p-6 lg:grid-cols-2 2xl:grid-cols-12">
      <IntakePanel className="2xl:col-span-3" delay={0} />
      <ResultsTerminal className="2xl:col-span-5" delay={100} />
      <HeatmapPanel className="lg:col-span-2 2xl:col-span-4" delay={200} />
      <TimeSeriesPanel className="lg:col-span-2 2xl:col-span-12" delay={300} />
    </div>
  );
}

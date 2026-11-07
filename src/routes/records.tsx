import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";

import { RiskBadge } from "@/components/retina/risk-badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PATIENTS, classifyRisk } from "@/lib/retina-data";
import { useRetina } from "@/lib/retina-store";

export const Route = createFileRoute("/records")({
  head: () => ({
    meta: [
      { title: "Historical Records · RetinaGuard" },
      { name: "description", content: "Longitudinal retinal evaluations, vitals and risk tiers for every patient." },
      { property: "og:title", content: "Historical Records · RetinaGuard" },
      { property: "og:description", content: "Browse past retinal evaluations and risk progression per patient." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: RecordsPage,
});

function RecordsPage() {
  const { selectPatient } = useRetina();
  const navigate = useNavigate();

  return (
    <div className="mx-auto max-w-6xl space-y-5 p-4 md:p-6">
      <div className="animate-fade-in-down">
        <p className="font-mono text-[0.65rem] uppercase tracking-[0.2em] text-primary">Archive</p>
        <h1 className="mt-1 text-2xl font-bold">Historical Records</h1>
        <p className="mt-1 text-sm text-muted-foreground">Every evaluation on file, newest last.</p>
      </div>

      {PATIENTS.map((p, idx) => (
        <section key={p.id} className="glass-panel overflow-hidden animate-fade-in-up" style={{ animationDelay: `${idx * 100}ms` }}>
          <header className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3.5">
            <div>
              <h2 className="text-sm font-semibold">{p.name}</h2>
              <p className="font-mono text-[0.65rem] text-muted-foreground">
                {p.id} · {p.caseLabel} · {p.age}
                {p.sex}
              </p>
            </div>
            <Button
              variant="glass"
              size="sm"
              onClick={() => {
                selectPatient(p.id);
                navigate({ to: "/" });
              }}
            >
              Open in terminal <ArrowUpRight />
            </Button>
          </header>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Evaluation</TableHead>
                <TableHead className="text-right">DR</TableHead>
                <TableHead className="text-right">Glaucoma</TableHead>
                <TableHead className="text-right">AMD</TableHead>
                <TableHead className="text-right">SBP</TableHead>
                <TableHead className="text-right">HbA1c</TableHead>
                <TableHead className="text-right">Tier</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {p.history.map((h) => (
                <TableRow key={h.label} className="font-mono text-xs">
                  <TableCell className="font-sans text-sm">{h.label}</TableCell>
                  <TableCell className="text-right">{h.dr}%</TableCell>
                  <TableCell className="text-right">{h.glaucoma}%</TableCell>
                  <TableCell className="text-right">{h.amd}%</TableCell>
                  <TableCell className="text-right">{h.systolic}</TableCell>
                  <TableCell className="text-right">{h.hba1c.toFixed(1)}%</TableCell>
                  <TableCell className="text-right">
                    <RiskBadge risk={classifyRisk(h.dr, h.glaucoma, h.amd)} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </section>
      ))}
    </div>
  );
}

import { useState, type FormEvent } from "react";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Search, UserPlus, UserRoundSearch } from "lucide-react";
import { toast } from "sonner";

import { RiskBadge } from "@/components/retina/risk-badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { initials, searchPatients } from "@/lib/retina-data";
import { useRetina } from "@/lib/retina-store";

export const Route = createFileRoute("/_clinic/hub")({
  head: () => ({
    meta: [
      { title: "Find a Patient · RetinaGuard" },
      { name: "description", content: "Search an existing patient by ID or register a new patient for retinal screening." },
      { property: "og:title", content: "Find a Patient · RetinaGuard" },
      { property: "og:description", content: "Look up a patient record or register a new patient before a fundus scan." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HubPage,
});

function HubPage() {
  const { patients, clinician } = useRetina();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [registerOpen, setRegisterOpen] = useState(false);
  const matches = searchPatients(patients, query);
  const firstName = clinician?.name.split(" ").slice(0, 2).join(" ") ?? "";

  const openFirst = (e: FormEvent) => {
    e.preventDefault();
    const target = matches[0];
    if (query.trim() && target) navigate({ to: "/scan/$patientId", params: { patientId: target.id } });
  };

  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-10 md:px-6 md:py-14">
      <div className="space-y-2 text-center">
        <p className="font-mono text-[0.65rem] uppercase tracking-[0.2em] text-primary">Step 2 · Patient</p>
        <h1 className="text-3xl font-bold md:text-4xl">Welcome back, {firstName}</h1>
        <p className="text-muted-foreground">Find the patient you're screening today, or register someone new.</p>
      </div>

      <div className="glass-panel space-y-4 p-5 md:p-6">
        <form onSubmit={openFirst} className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />
            <Input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by patient ID (e.g. P-1001) or name"
              aria-label="Search patients"
              className="h-14 rounded-xl pl-12 text-base"
            />
          </div>
          <Button type="button" variant="glow" className="h-14 rounded-xl px-6 text-base" onClick={() => setRegisterOpen(true)}>
            <UserPlus /> Register New Patient
          </Button>
        </form>
      </div>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <p className="font-mono text-[0.65rem] uppercase tracking-[0.2em] text-muted-foreground">
            {query.trim() ? `${matches.length} match${matches.length === 1 ? "" : "es"}` : "Recent patients"}
          </p>
        </div>

        {matches.length === 0 ? (
          <div className="glass-panel flex flex-col items-center gap-3 p-10 text-center animate-fade-in-up">
            <UserRoundSearch className="size-8 text-muted-foreground" />
            <p className="font-medium">No patient matches "{query}"</p>
            <p className="text-sm text-muted-foreground">Check the ID, or register them as a new patient.</p>
            <Button variant="glass" onClick={() => setRegisterOpen(true)}>
              <UserPlus /> Register New Patient
            </Button>
          </div>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {matches.map((p, i) => (
              <li key={p.id} className="animate-fade-in-up" style={{ animationDelay: `${i * 60}ms` }}>
                <Link
                  to="/scan/$patientId"
                  params={{ patientId: p.id }}
                  className="glass-panel group flex items-center gap-4 p-4 transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-glow"
                >
                  <span className="grid size-12 shrink-0 place-items-center rounded-full bg-accent font-display text-sm font-semibold ring-1 ring-primary/30">
                    {initials(p.name)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{p.name}</span>
                    <span className="block font-mono text-[0.7rem] text-muted-foreground">
                      {p.id} · {p.age}
                      {p.sex} · {p.caseLabel}
                    </span>
                    <span className="mt-2 block">
                      {p.result ? (
                        <RiskBadge risk={p.result.risk} />
                      ) : (
                        <span className="font-mono text-[0.65rem] uppercase text-muted-foreground">Awaiting first scan</span>
                      )}
                    </span>
                  </span>
                  <ArrowRight className="size-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-primary" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <RegisterDialog open={registerOpen} onOpenChange={setRegisterOpen} defaultName={/\d/.test(query) ? "" : query} />
    </div>
  );
}

function RegisterDialog({
  open,
  onOpenChange,
  defaultName,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  defaultName: string;
}) {
  const { registerPatient } = useRetina();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [age, setAge] = useState("");
  const [sex, setSex] = useState<"M" | "F" | "">("");
  const [error, setError] = useState<string | null>(null);

  const reset = () => {
    setName(defaultName.trim());
    setAge("");
    setSex("");
    setError(null);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const n = Number(age);
    if (name.trim().length < 2) return setError("Enter the patient's full name.");
    if (!Number.isInteger(n) || n < 1 || n > 120) return setError("Enter an age between 1 and 120.");
    if (!sex) return setError("Select the patient's sex.");
    const p = registerPatient({ name, age: n, sex });
    toast.success(`${p.name} registered`, { description: `Patient ID ${p.id}` });
    onOpenChange(false);
    navigate({ to: "/scan/$patientId", params: { patientId: p.id } });
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (v) reset();
        onOpenChange(v);
      }}
    >
      <DialogContent className="glass-panel sm:max-w-md">
        <form onSubmit={submit} className="space-y-5" noValidate>
          <DialogHeader>
            <DialogTitle>Register new patient</DialogTitle>
            <DialogDescription>A patient ID is created automatically. Medical history is added on the next screen.</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="new-name">Full name</Label>
            <Input id="new-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Priya Nair" className="h-11" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="new-age">Age</Label>
              <Input id="new-age" type="number" min={1} max={120} value={age} onChange={(e) => setAge(e.target.value)} className="h-11" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="new-sex">Sex</Label>
              <Select value={sex} onValueChange={(v) => setSex(v as "M" | "F")}>
                <SelectTrigger id="new-sex" className="h-11">
                  <SelectValue placeholder="Select" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="F">Female</SelectItem>
                  <SelectItem value="M">Male</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          {error && (
            <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          )}
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="glow">
              Register & continue <ArrowRight />
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

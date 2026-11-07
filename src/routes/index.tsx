import { useState, type FormEvent } from "react";
import { Navigate, createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Eye, EyeOff, Loader2, Lock, Mail, ScanSearch, ShieldCheck, Sparkles } from "lucide-react";

import fundus from "@/assets/fundus.jpg";
import { Brand } from "@/components/retina/brand";
import { StepTracker } from "@/components/retina/step-tracker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useRetina } from "@/lib/retina-store";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Clinician Sign In · RetinaGuard" },
      {
        name: "description",
        content: "Sign in to RetinaGuard to screen patients' fundus images for diabetic retinopathy, glaucoma and AMD risk.",
      },
      { property: "og:title", content: "Clinician Sign In · RetinaGuard" },
      {
        property: "og:description",
        content: "Secure clinician access to AI retinal screening, Grad-CAM explainability and 6-month risk triage.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LoginPage,
});

const DEMO = { email: "clinician@retinaguard.health", password: "demo1234" };

const FEATURES = [
  { icon: ScanSearch, text: "Screens for DR, glaucoma and AMD in one pass" },
  { icon: Sparkles, text: "Grad-CAM heatmaps show what the model saw" },
  { icon: ShieldCheck, text: "6-month triage alert for every patient" },
];

function LoginPage() {
  const { ready, clinician, signIn } = useRetina();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (ready && clinician && !busy) return <Navigate to="/hub" replace />;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email)) return setError("Enter a valid work email.");
    if (password.length < 4) return setError("Password must be at least 4 characters.");
    setError(null);
    setBusy(true);
    window.setTimeout(() => {
      signIn(email.trim());
      navigate({ to: "/hub" });
    }, 700);
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Brand side */}
      <aside className="relative hidden overflow-hidden border-r bg-grid lg:flex lg:flex-col lg:justify-between lg:p-12">
        <Brand />
        <div className="relative mx-auto my-10 size-[22rem] animate-fade-in-up">
          <span className="absolute -inset-6 rounded-full border border-dashed border-primary/30 animate-orbit" />
          <span className="absolute -inset-1 rounded-full border-2 border-primary/15 border-t-primary/70 animate-orbit-reverse" />
          <img src={fundus} alt="Retinal fundus photograph" width={1024} height={1024} className="size-full rounded-full object-cover shadow-glow" />
          <span className="absolute inset-0 overflow-hidden rounded-full">
            <span className="absolute inset-x-0 h-16 scanline animate-scan" />
          </span>
        </div>
        <div className="space-y-5 animate-fade-in-up" style={{ animationDelay: "150ms" }}>
          <h2 className="max-w-md font-display text-3xl font-bold leading-tight">
            See retinal disease <span className="text-gradient">before it steals sight.</span>
          </h2>
          <ul className="space-y-2.5">
            {FEATURES.map((f) => (
              <li key={f.text} className="flex items-center gap-3 text-sm text-muted-foreground">
                <span className="grid size-7 place-items-center rounded-lg bg-primary/10 text-primary ring-1 ring-primary/25">
                  <f.icon className="size-3.5" />
                </span>
                {f.text}
              </li>
            ))}
          </ul>
        </div>
      </aside>

      {/* Form side */}
      <main className="flex flex-col items-center justify-center gap-8 p-6 md:p-12">
        <div className="lg:hidden">
          <Brand />
        </div>
        <StepTracker current={1} />
        <form onSubmit={submit} className="glass-panel w-full max-w-md space-y-5 p-7 animate-page-in" noValidate>
          <div>
            <p className="font-mono text-[0.65rem] uppercase tracking-[0.2em] text-primary">Step 1 · Secure access</p>
            <h1 className="mt-2 text-2xl font-bold">Clinician sign in</h1>
            <p className="mt-1 text-sm text-muted-foreground">Use your hospital work account to open the screening terminal.</p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">Work email</Label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="name@hospital.org"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-11 pl-9"
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="password"
                type={show ? "text" : "password"}
                autoComplete="current-password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-11 pl-9 pr-10"
              />
              <button
                type="button"
                onClick={() => setShow((s) => !s)}
                aria-label={show ? "Hide password" : "Show password"}
                className="absolute right-2 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-md text-muted-foreground hover:text-foreground"
              >
                {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
          </div>

          {error && (
            <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive animate-fade-in-down">
              {error}
            </p>
          )}

          <Button type="submit" variant="glow" size="xl" className="w-full" disabled={busy}>
            {busy ? <Loader2 className="animate-spin" /> : null}
            {busy ? "Verifying credentials…" : "Sign in"}
            {!busy && <ArrowRight />}
          </Button>

          <button
            type="button"
            onClick={() => {
              setEmail(DEMO.email);
              setPassword(DEMO.password);
              setError(null);
            }}
            className="w-full text-center font-mono text-[0.7rem] text-muted-foreground underline-offset-4 hover:text-primary hover:underline"
          >
            Fill in demo clinician account
          </button>
        </form>
        <p className="font-mono text-[0.6rem] text-muted-foreground">Simulated outputs · not for clinical use</p>
      </main>
    </div>
  );
}

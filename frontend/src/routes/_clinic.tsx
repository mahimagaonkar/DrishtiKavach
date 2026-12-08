import { Link, Navigate, Outlet, createFileRoute, useNavigate, useRouterState } from "@tanstack/react-router";
import { Loader2, LogOut } from "lucide-react";

import { Brand } from "@/components/retina/brand";
import { StepTracker } from "@/components/retina/step-tracker";
import { Button } from "@/components/ui/button";
import { initials } from "@/lib/retina-data";
import { useRetina } from "@/lib/retina-store";

export const Route = createFileRoute("/_clinic")({
  component: ClinicLayout,
});

function stepFor(pathname: string) {
  if (pathname.startsWith("/report")) return 4;
  if (pathname.startsWith("/scan")) return 3;
  return 2;
}

function ClinicLayout() {
  const { ready, clinician, signOut } = useRetina();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const navigate = useNavigate();

  if (!ready) {
    return (
      <div className="grid min-h-screen place-items-center">
        <Loader2 className="size-6 animate-spin text-primary" />
      </div>
    );
  }
  if (!clinician) return <Navigate to="/" replace />;

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-30 border-b bg-background/70 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 md:px-6">
          <Link to="/hub" aria-label="RetinaGuard home">
            <Brand />
          </Link>
          <StepTracker current={stepFor(pathname)} className="mx-auto" />
          <div className="flex items-center gap-2">
            <span className="hidden text-right leading-tight md:block">
              <span className="block text-sm font-medium">{clinician.name}</span>
              <span className="block font-mono text-[0.6rem] text-muted-foreground">{clinician.email}</span>
            </span>
            <span className="grid size-9 place-items-center rounded-full bg-accent font-display text-xs font-semibold ring-1 ring-primary/30">
              {initials(clinician.name)}
            </span>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Sign out"
              title="Sign out"
              onClick={() => {
                signOut();
                navigate({ to: "/" });
              }}
            >
              <LogOut />
            </Button>
          </div>
        </div>
      </header>
      <main className="flex-1 bg-grid">
        <div key={pathname} className="animate-page-in">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

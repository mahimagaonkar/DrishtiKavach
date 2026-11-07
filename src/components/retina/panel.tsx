import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

interface PanelProps {
  code: string;
  title: string;
  icon: LucideIcon;
  actions?: ReactNode;
  children: ReactNode;
  className?: string | undefined;
  delay?: number | undefined;
}

export function Panel({ code, title, icon: Icon, actions, children, className, delay = 0 }: PanelProps) {
  return (
    <section
      className={cn("glass-panel relative flex flex-col overflow-hidden animate-fade-in-up", className)}
      style={{ animationDelay: `${delay}ms` }}
    >
      <header className="flex items-center justify-between gap-3 border-b px-5 py-3.5">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary ring-1 ring-primary/25">
            <Icon className="size-4" />
          </span>
          <div className="min-w-0">
            <p className="font-mono text-[0.65rem] uppercase tracking-[0.2em] text-muted-foreground">
              {code}
            </p>
            <h2 className="truncate text-sm font-semibold text-foreground">{title}</h2>
          </div>
        </div>
        {actions}
      </header>
      <div className="flex flex-1 flex-col p-5">{children}</div>
    </section>
  );
}

import { Link, useRouterState } from "@tanstack/react-router";
import { ClipboardPlus, History, LayoutDashboard, ScanEye, Settings, Activity } from "lucide-react";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { RiskBadge } from "@/components/retina/risk-badge";
import { useRetina } from "@/lib/retina-store";

const NAV = [
  { title: "Dashboard", url: "/", icon: LayoutDashboard },
  { title: "Patient Intake", url: "/intake", icon: ClipboardPlus },
  { title: "Historical Records", url: "/records", icon: History },
  { title: "Settings", url: "/settings", icon: Settings },
] as const;

export function AppSidebar() {
  const { patient, result, vitals } = useRetina();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const initials = patient.name
    .split(" ")
    .map((n) => n[0])
    .join("");

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="px-3 pt-4">
        <Link to="/" className="flex items-center gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-gradient-primary text-primary-foreground shadow-glow">
            <ScanEye className="size-5" />
          </span>
          <div className="leading-tight group-data-[collapsible=icon]:hidden">
            <p className="font-display text-base font-bold tracking-tight">
              Retina<span className="text-primary">Guard</span>
            </p>
            <p className="font-mono text-[0.6rem] uppercase tracking-[0.18em] text-muted-foreground">
              Clinical AI Terminal
            </p>
          </div>
        </Link>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup className="group-data-[collapsible=icon]:hidden">
          <SidebarGroupLabel className="font-mono uppercase tracking-[0.16em]">
            Active Patient Profiler
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <div key={patient.id} className="glass-inset animate-fade-in-up space-y-3 p-3">
              <div className="flex items-center gap-3">
                <span className="grid size-10 place-items-center rounded-full bg-accent font-display text-sm font-semibold text-accent-foreground ring-1 ring-primary/30">
                  {initials}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{patient.name}</p>
                  <p className="font-mono text-[0.65rem] text-muted-foreground">
                    {patient.id} · {patient.age}
                    {patient.sex} · T2DM {patient.diabetesYears}y
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 text-center">
                <div className="rounded-md bg-muted/60 px-2 py-1.5">
                  <p className="font-mono text-[0.6rem] uppercase text-muted-foreground">SBP</p>
                  <p className="font-mono text-sm font-semibold">{vitals.systolic}</p>
                </div>
                <div className="rounded-md bg-muted/60 px-2 py-1.5">
                  <p className="font-mono text-[0.6rem] uppercase text-muted-foreground">HbA1c</p>
                  <p className="font-mono text-sm font-semibold">{vitals.hba1c.toFixed(1)}%</p>
                </div>
              </div>
              <RiskBadge risk={result.risk} />
            </div>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel className="font-mono uppercase tracking-[0.16em]">Navigation</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {NAV.map((item) => (
                <SidebarMenuItem key={item.url}>
                  <SidebarMenuButton asChild isActive={pathname === item.url} tooltip={item.title}>
                    <Link to={item.url}>
                      <item.icon />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="group-data-[collapsible=icon]:hidden">
        <div className="glass-inset flex items-center gap-2 px-3 py-2">
          <Activity className="size-3.5 animate-pulse text-risk-low" />
          <p className="font-mono text-[0.65rem] text-muted-foreground">
            Model RG-Fundus v4.2 · online
          </p>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}

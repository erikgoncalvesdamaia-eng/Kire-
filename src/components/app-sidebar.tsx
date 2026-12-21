import { Link, useRouterState } from "@tanstack/react-router";
import { LayoutDashboard, Store, Plug, GitCompareArrows, FlaskConical, ScrollText, KeyRound, LogOut } from "lucide-react";
import { Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupContent, SidebarGroupLabel, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem } from "@/components/ui/sidebar";
import { Logo } from "./logo";
import { signOut } from "./auth-gate";

const items = [
  { title: "Visão Geral", url: "/", icon: LayoutDashboard },
  { title: "Catálogo de Conectores", url: "/catalogo", icon: Store },
  { title: "Minhas Conexões", url: "/conexoes", icon: Plug },
  { title: "Mapeador de Campos", url: "/mapeador", icon: GitCompareArrows },
  { title: "Simulador de Eventos", url: "/simulador", icon: FlaskConical },
  { title: "Logs e Monitoramento", url: "/logs", icon: ScrollText },
  { title: "API Keys e Bridge", url: "/api-keys", icon: KeyRound, LogOut },
] as const;

export function AppSidebar() {
  const path = useRouterState({ select: (r) => r.location.pathname });
  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="h-14 flex-row items-center gap-2 border-b border-sidebar-border px-3">
        <Logo className="size-7 shrink-0" />
        <span className="font-display text-base font-bold tracking-tight group-data-[collapsible=icon]:hidden">KIRE <span className="text-primary">Connect</span></span>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Integração</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {items.map((i) => (
                <SidebarMenuItem key={i.url}>
                  <SidebarMenuButton asChild isActive={path === i.url} tooltip={i.title}>
                    <Link to={i.url}><i.icon /><span>{i.title}</span></Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton tooltip="Sair" onClick={() => void signOut()}><LogOut /><span>Sair</span></SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}

import { ReactNode } from "react";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "./app-sidebar";

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const style = {
    "--sidebar-width": "18rem",
    "--sidebar-width-icon": "4rem",
  } as React.CSSProperties;

  return (
    <SidebarProvider style={style}>
      <div className="flex min-h-screen w-full bg-[#f9fafb]">
        <AppSidebar />
        <div className="flex flex-col flex-1 min-w-0">
          <header className="h-20 flex items-center px-8 border-b border-border/40 bg-white/50 backdrop-blur-xl sticky top-0 z-30">
            <SidebarTrigger className="hover:bg-muted p-2 rounded-lg transition-colors" />
          </header>
          <main className="flex-1 p-8 overflow-y-auto">
            <div className="max-w-6xl mx-auto w-full">
              {children}
            </div>
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}

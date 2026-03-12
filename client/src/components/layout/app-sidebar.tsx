import { Link, useLocation } from "wouter";
import {
  LayoutDashboard,
  ListTodo,
  Truck,
  PackageSearch,
  ClipboardList,
  Users,
  Printer,
  ChevronRight,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarFooter,
} from "@/components/ui/sidebar";
import { useRole } from "@/lib/role-context";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const supervisorItems = [
  { title: "Dashboard", url: "/", icon: LayoutDashboard },
  { title: "Order Queue", url: "/orders", icon: ListTodo },
  { title: "Create Run", url: "/runs/create", icon: Truck },
];

const staffItems = [
  { title: "Pick Screen", url: "/staff/pick", icon: ClipboardList },
  { title: "Sign Off", url: "/staff/signoff", icon: Users },
  { title: "Print View", url: "/staff/print", icon: Printer },
];

export function AppSidebar() {
  const [location] = useLocation();
  const { role, setRole, isSupervisor } = useRole();

  const navItems = isSupervisor ? supervisorItems : staffItems;
  const otherRole = isSupervisor ? "staff" : "supervisor";

  return (
    <Sidebar>
      <SidebarHeader className="p-5 pb-4">
        <div className="flex items-center gap-3">
          <div className="bg-primary text-primary-foreground p-2 rounded-xl shadow-sm flex-shrink-0">
            <PackageSearch className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h2 className="font-bold text-base leading-tight text-foreground">Warehouse</h2>
            <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">
              Management
            </p>
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent className="px-3">
        {/* Role badge */}
        <div className="px-2 mb-3">
          <div className="flex items-center gap-2">
            <Badge
              variant={isSupervisor ? "default" : "secondary"}
              className="text-xs font-semibold px-2.5 py-0.5"
              data-testid="badge-current-role"
            >
              {isSupervisor ? "Supervisor" : "Staff"}
            </Badge>
            <span className="text-xs text-muted-foreground">Mode</span>
          </div>
        </div>

        <SidebarGroup>
          <SidebarGroupLabel className="text-xs font-semibold tracking-wider text-muted-foreground uppercase mb-1 px-2">
            {isSupervisor ? "Operasional" : "Aktivitas Staff"}
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="gap-1">
              {navItems.map((item) => {
                const isActive =
                  item.url === "/"
                    ? location === "/"
                    : location.startsWith(item.url);
                return (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton
                      asChild
                      isActive={isActive}
                      className={`rounded-lg transition-colors py-5 px-3 ${
                        isActive
                          ? "bg-primary/8 text-primary font-semibold"
                          : "text-muted-foreground"
                      }`}
                    >
                      <Link href={item.url} className="flex items-center gap-3 w-full">
                        <item.icon className={`w-4 h-4 flex-shrink-0 ${isActive ? "text-primary" : ""}`} />
                        <span className="text-sm">{item.title}</span>
                        {isActive && (
                          <ChevronRight className="w-3.5 h-3.5 ml-auto text-primary/60" />
                        )}
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="p-3 border-t border-border/40">
        <Button
          variant="outline"
          size="sm"
          className="w-full gap-2 text-sm justify-start"
          onClick={() => {
            setRole(otherRole as "supervisor" | "staff");
          }}
          data-testid="button-switch-role"
        >
          {isSupervisor ? (
            <Users className="w-4 h-4 text-muted-foreground" />
          ) : (
            <LayoutDashboard className="w-4 h-4 text-muted-foreground" />
          )}
          <span className="text-muted-foreground">
            Switch ke{" "}
            <strong className="text-foreground capitalize">{otherRole}</strong>
          </span>
        </Button>
      </SidebarFooter>
    </Sidebar>
  );
}

import { Switch, Route } from "wouter";
import { QueryClientProvider } from "@tanstack/react-query";

import { queryClient } from "./lib/queryClient";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { RoleProvider } from "@/lib/role-context";

import { Layout } from "@/components/layout/layout";
import Dashboard from "@/pages/dashboard";
import OrderQueue from "@/pages/order-queue";
import CreateRun from "@/pages/create-run";
import StaffPick from "@/pages/staff-pick";
import StaffSignoff from "@/pages/staff-signoff";
import StaffPrint from "@/pages/staff-print";
import NotFound from "@/pages/not-found";

function Router() {
  return (
    <Layout>
      <Switch>
        {/* Supervisor routes */}
        <Route path="/" component={Dashboard} />
        <Route path="/orders" component={OrderQueue} />
        <Route path="/runs/create" component={CreateRun} />

        {/* Staff routes */}
        <Route path="/staff/pick" component={StaffPick} />
        <Route path="/staff/signoff" component={StaffSignoff} />
        <Route path="/staff/signoff/:runId" component={StaffSignoff} />
        <Route path="/staff/print" component={StaffPrint} />
        <Route path="/staff/print/:runId" component={StaffPrint} />

        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <RoleProvider>
          <Toaster />
          <Router />
        </RoleProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;

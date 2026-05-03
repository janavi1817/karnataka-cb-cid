import React from "react";
import { Switch, Route, Router as WouterRouter, Redirect } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AppLayout } from "@/components/layout/app-layout";
import { AuthProvider, useAuth } from "@/lib/auth-context";
import { ThemeProvider } from "@/lib/theme-context";
import { IntelligenceAgent } from "@/components/intelligence-agent";
import LoginPage from "@/pages/login";
import Dashboard from "@/pages/dashboard";
import InvestigationsList from "@/pages/investigations/list";
import NewInvestigation from "@/pages/investigations/new";
import InvestigationDetail from "@/pages/investigations/detail";
import CampaignsList from "@/pages/campaigns/list";
import CampaignDetail from "@/pages/campaigns/detail";
import NetworkGraph from "@/pages/network-graph";
import Reports from "@/pages/reports";
import Settings from "@/pages/settings";
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient();

function ProtectedRoutes() {
  const { isAuthenticated } = useAuth();
  if (!isAuthenticated) return <Redirect to="/login" />;
  return (
    <AppLayout>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/scan" component={NewInvestigation} />
        <Route path="/investigations" component={InvestigationsList} />
        <Route path="/investigations/new" component={NewInvestigation} />
        <Route path="/investigations/:id" component={InvestigationDetail} />
        <Route path="/campaigns" component={CampaignsList} />
        <Route path="/campaigns/:clusterId" component={CampaignDetail} />
        <Route path="/network" component={NetworkGraph} />
        <Route path="/reports" component={Reports} />
        <Route path="/settings" component={Settings} />
        <Route component={NotFound} />
      </Switch>
    </AppLayout>
  );
}

function AppRouter() {
  const { isAuthenticated } = useAuth();
  return (
    <Switch>
      <Route path="/login">{isAuthenticated ? <Redirect to="/" /> : <LoginPage />}</Route>
      <Route>{() => <ProtectedRoutes />}</Route>
    </Switch>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthProvider>
          <TooltipProvider>
            <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
              <AppRouter />
            </WouterRouter>
            <IntelligenceAgent />
            <Toaster />
          </TooltipProvider>
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

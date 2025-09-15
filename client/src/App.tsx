import { Switch, Route, Link, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Package, Briefcase } from "lucide-react";
import { AuthProvider } from "@/contexts/AuthContext";
import ProtectedRoute from "@/components/ProtectedRoute";
import NotFound from "@/pages/not-found";
import DTFNesting from "@/pages/dtf-nesting";
import JobQueue from "@/pages/job-queue";
import LandingPage from "@/pages/landing";
import RegisterPage from "@/pages/register";
import LoginPage from "@/pages/login";
import DashboardPage from "@/pages/dashboard";
import ForgotPasswordPage from "@/pages/forgot-password";
import ContactPage from "@/pages/contact";
import ReportsPage from "@/pages/reports";

function Navigation() {
  const [location] = useLocation();
  
  const navItems = [
    { path: "/dashboard", label: "Dashboard", icon: Briefcase },
    { path: "/app", label: "DTF Nesting", icon: Package },
    { path: "/jobs", label: "Job Queue", icon: Briefcase },
  ];
  
  return (
    <Card className="p-4 m-4 mb-0">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-1">
          <h1 className="text-xl font-bold mr-6">DTF Auto-Nesting Pro</h1>
          <Separator orientation="vertical" className="h-6" />
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location === item.path;
            return (
              <Link key={item.path} href={item.path}>
                <Button 
                  variant={isActive ? "default" : "ghost"}
                  size="sm"
                  className="flex items-center gap-2"
                  data-testid={`nav-${item.path.slice(1) || 'home'}`}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </Button>
              </Link>
            );
          })}
        </div>
      </div>
    </Card>
  );
}

function Router() {
  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <div className="p-4 pt-0">
        <Switch>
          <Route path="/" component={LandingPage} />
          <Route path="/register" component={RegisterPage} />
          <Route path="/login" component={LoginPage} />
          <Route path="/forgot-password" component={ForgotPasswordPage} />
          <Route path="/contact" component={ContactPage} />
          <Route 
            path="/dashboard" 
            component={() => (
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            )} 
          />
          <Route 
            path="/reports" 
            component={() => (
              <ProtectedRoute>
                <ReportsPage />
              </ProtectedRoute>
            )} 
          />
          <Route 
            path="/app" 
            component={() => (
              <ProtectedRoute>
                <DTFNesting />
              </ProtectedRoute>
            )} 
          />
          <Route 
            path="/dtf-nesting" 
            component={() => (
              <ProtectedRoute>
                <DTFNesting />
              </ProtectedRoute>
            )} 
          />
          <Route 
            path="/jobs" 
            component={() => (
              <ProtectedRoute>
                <JobQueue />
              </ProtectedRoute>
            )} 
          />
          <Route component={NotFound} />
        </Switch>
      </div>
    </div>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;

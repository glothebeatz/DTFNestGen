import { Switch, Route, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/contexts/AuthContext";
import ProtectedRoute from "@/components/ProtectedRoute";
import NotFound from "@/pages/not-found";
import DTFNesting from "@/pages/dtf-nesting";
import JobQueue from "@/pages/job-queue";
import BetterStackLanding from "@/pages/BetterStackLanding";
import RegisterPage from "@/pages/register-modern";
import LoginPage from "@/pages/login-modern";
import DashboardPage from "@/pages/dashboard";
import ForgotPasswordPage from "@/pages/forgot-password";
import ContactPage from "@/pages/contact";
import ReportsPage from "@/pages/reports";
import { VerticalSidebar } from "@/components/modern/VerticalSidebar";
import { useAuth } from "@/contexts/AuthContext";

function ModernAppLayout() {
  const [location, navigate] = useLocation();
  const { user } = useAuth();

  const handleViewChange = (view: 'dashboard' | 'nesting' | 'jobs' | 'reports') => {
    const pathMap = {
      dashboard: '/dashboard',
      nesting: '/app',
      jobs: '/jobs',
      reports: '/reports'
    };
    navigate(pathMap[view]);
  };

  const getCurrentView = (): 'dashboard' | 'nesting' | 'jobs' | 'reports' => {
    if (location === '/dashboard') return 'dashboard';
    if (location === '/jobs') return 'jobs';
    if (location === '/reports') return 'reports';
    return 'nesting';
  };

  return (
    <div className="min-h-screen bg-bs-bg-primary main-layout">
      <VerticalSidebar
        currentView={getCurrentView()}
        onViewChange={handleViewChange}
        user={user ? { name: user.companyName || user.fullName || user.email, email: user.email } : undefined}
      />
      <div className="main-content">
        <Switch>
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

function Router() {
  const [location] = useLocation();

  // Use modern layout for authenticated app routes
  const appRoutes = ['/dashboard', '/app', '/dtf-nesting', '/jobs', '/reports'];
  const isAppRoute = appRoutes.some(route => location.startsWith(route));

  if (isAppRoute) {
    return <ModernAppLayout />;
  }

  // Use traditional layout for auth and landing pages
  return (
    <div className="min-h-screen bg-bs-bg-primary">
      <Switch>
        <Route path="/" component={BetterStackLanding} />
        <Route path="/register" component={RegisterPage} />
        <Route path="/login" component={LoginPage} />
        <Route path="/forgot-password" component={ForgotPasswordPage} />
        <Route path="/contact" component={ContactPage} />
        <Route component={NotFound} />
      </Switch>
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
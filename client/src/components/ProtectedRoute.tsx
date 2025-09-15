import { useEffect } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Shield, Clock, CheckCircle } from "lucide-react";

interface ProtectedRouteProps {
  children: React.ReactNode;
  requireAuth?: boolean;
}

function LoadingScreen() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-blue-950 dark:to-indigo-900 flex items-center justify-center p-4">
      <Card className="w-full max-w-md bg-white dark:bg-gray-900 shadow-2xl">
        <CardContent className="p-8 text-center space-y-6">
          <div className="flex justify-center">
            <div className="p-4 bg-blue-100 dark:bg-blue-900/20 rounded-lg">
              <Shield className="w-8 h-8 text-blue-600 animate-pulse" />
            </div>
          </div>
          
          <div>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
              Authenticating...
            </h2>
            <p className="text-gray-600 dark:text-gray-300">
              Verifying your session and loading your account
            </p>
          </div>
          
          <div className="space-y-2">
            <div className="flex items-center justify-center gap-3 text-sm text-gray-600 dark:text-gray-300">
              <Clock className="w-4 h-4 animate-spin" />
              <span>Checking authentication status</span>
            </div>
            
            <Separator />
            
            <div className="flex items-center justify-center gap-2 text-xs text-gray-500 dark:text-gray-400">
              <CheckCircle className="w-3 h-3" />
              <span>Secure session management</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function AuthenticationRequired() {
  const [, navigate] = useLocation();

  useEffect(() => {
    // Redirect to login immediately for better UX
    navigate("/login");
  }, [navigate]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50 to-orange-100 dark:from-red-950 dark:to-orange-900 flex items-center justify-center p-4">
      <Card className="w-full max-w-md bg-white dark:bg-gray-900 shadow-2xl">
        <CardContent className="p-8 text-center space-y-6">
          <div className="flex justify-center">
            <div className="p-4 bg-red-100 dark:bg-red-900/20 rounded-lg">
              <Shield className="w-8 h-8 text-red-600" />
            </div>
          </div>
          
          <div>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
              Authentication Required
            </h2>
            <p className="text-gray-600 dark:text-gray-300">
              Please log in to access this page. Redirecting to login...
            </p>
          </div>
          
          <div className="space-y-2">
            <div className="flex items-center justify-center gap-3 text-sm text-gray-600 dark:text-gray-300">
              <Clock className="w-4 h-4 animate-pulse" />
              <span>Redirecting to login...</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function ProtectedRoute({ children, requireAuth = true }: ProtectedRouteProps) {
  const { isAuthenticated, isLoading } = useAuth();

  // Show loading screen while checking authentication
  if (isLoading) {
    return <LoadingScreen />;
  }

  // If authentication is required but user is not authenticated
  if (requireAuth && !isAuthenticated) {
    return <AuthenticationRequired />;
  }

  // If user is authenticated or authentication is not required, render children
  return <>{children}</>;
}
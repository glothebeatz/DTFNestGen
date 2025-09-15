import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Link } from "wouter";
import { ArrowLeft, Mail, Shield } from "lucide-react";

export default function ForgotPasswordPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-blue-950 dark:to-indigo-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <Card className="bg-white dark:bg-gray-900 shadow-2xl">
          <CardHeader className="text-center">
            <div className="flex justify-center mb-4">
              <div className="p-3 bg-blue-100 dark:bg-blue-900/20 rounded-lg">
                <Mail className="w-6 h-6 text-blue-600" />
              </div>
            </div>
            
            <CardTitle className="text-2xl">Password Reset</CardTitle>
            <CardDescription>
              Get back into your DTF Auto-Nesting Pro account
            </CardDescription>
          </CardHeader>
          
          <CardContent className="space-y-6">
            <div className="text-center space-y-4">
              <div className="p-4 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg border border-yellow-200 dark:border-yellow-800">
                <h3 className="font-semibold text-yellow-800 dark:text-yellow-300 mb-2">
                  Password Reset Coming Soon
                </h3>
                <p className="text-sm text-yellow-700 dark:text-yellow-400">
                  Our automated password reset system is currently being set up. 
                  In the meantime, our support team can help you regain access.
                </p>
              </div>
              
              <div className="space-y-3">
                <Button 
                  className="w-full bg-blue-600 hover:bg-blue-700"
                  data-testid="button-contact-support"
                >
                  <Mail className="w-4 h-4 mr-2" />
                  Contact Support for Password Reset
                </Button>
                
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Our team typically responds within 2 hours during business hours
                </p>
              </div>
              
              <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                  Remember your password?
                </p>
                <Link href="/login">
                  <Button variant="outline" className="w-full" data-testid="button-back-login">
                    <ArrowLeft className="w-4 h-4 mr-2" />
                    Back to Login
                  </Button>
                </Link>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <div className="mt-6 text-center">
          <Link href="/" className="text-blue-600 hover:text-blue-700 text-sm">
            ← Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}
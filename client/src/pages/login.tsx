import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Link, useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { 
  Shield, 
  ArrowLeft,
  Mail,
  Lock,
  Zap,
  TrendingUp,
  Users
} from "lucide-react";

// Login form schema
const loginSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

type LoginForm = z.infer<typeof loginSchema>;

function LoginBenefits() {
  const stats = [
    {
      icon: <Users className="w-6 h-6 text-blue-500" />,
      value: "500+",
      label: "Print Shops",
      description: "Trust our platform"
    },
    {
      icon: <TrendingUp className="w-6 h-6 text-green-500" />,
      value: "25%",
      label: "Material Savings",
      description: "Average cost reduction"
    },
    {
      icon: <Zap className="w-6 h-6 text-orange-500" />,
      value: "30s",
      label: "Processing Time",
      description: "Per layout optimization"
    }
  ];

  return (
    <div className="space-y-8">
      <div className="text-center">
        <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">
          Welcome Back to DTF Pro
        </h2>
        <p className="text-lg text-gray-600 dark:text-gray-300">
          Continue optimizing your DTF printing operations with the industry's leading auto-nesting software
        </p>
      </div>
      
      <div className="grid grid-cols-3 gap-6">
        {stats.map((stat, index) => (
          <div key={index} className="text-center">
            <div className="flex justify-center mb-3">
              <div className="p-3 bg-white dark:bg-gray-800 rounded-lg shadow-sm">
                {stat.icon}
              </div>
            </div>
            <div className="text-2xl font-bold text-gray-900 dark:text-white">
              {stat.value}
            </div>
            <div className="text-sm font-medium text-gray-700 dark:text-gray-300">
              {stat.label}
            </div>
            <div className="text-xs text-gray-500 dark:text-gray-400">
              {stat.description}
            </div>
          </div>
        ))}
      </div>
      
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 p-6 rounded-lg">
        <h3 className="font-semibold text-gray-900 dark:text-white mb-2">
          What's New This Week
        </h3>
        <ul className="text-sm text-gray-600 dark:text-gray-300 space-y-1">
          <li>• Enhanced auto-nesting algorithms for even better material utilization</li>
          <li>• New PDF export options with customizable cut line styles</li>
          <li>• Improved job queue management with priority settings</li>
        </ul>
      </div>
    </div>
  );
}

export default function LoginPage() {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const { login } = useAuth();
  
  const form = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const loginMutation = useMutation({
    mutationFn: async (data: LoginForm) => {
      await login(data.email, data.password);
    },
    onSuccess: () => {
      toast({
        title: "Welcome Back!",
        description: "Successfully logged in to DTF Auto-Nesting Pro.",
      });
      navigate("/dashboard");
    },
    onError: (error: any) => {
      toast({
        title: "Login Failed",
        description: error.message || "Invalid email or password. Please try again.",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: LoginForm) => {
    loginMutation.mutate(data);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-blue-950 dark:to-indigo-900 flex items-center justify-center p-4">
      <div className="w-full max-w-6xl grid lg:grid-cols-2 gap-8 lg:gap-12 items-center">
        {/* Left Side - Welcome Back Content */}
        <div className="hidden lg:block">
          <div className="max-w-md">
            <Link href="/" className="inline-flex items-center gap-2 text-orange-600 hover:text-orange-700 mb-6">
              <ArrowLeft className="w-4 h-4" />
              Back to Home
            </Link>
            
            <div className="mb-8">
              <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-4">
                DTF Auto-Nesting Pro
              </h1>
              <p className="text-xl text-gray-600 dark:text-gray-300">
                The smart way to optimize DTF layouts and maximize your material efficiency
              </p>
            </div>
            
            <LoginBenefits />
          </div>
        </div>
        
        {/* Right Side - Login Form */}
        <div className="w-full max-w-md mx-auto">
          <Card className="bg-white dark:bg-gray-900 shadow-2xl">
            <CardHeader className="text-center px-4 sm:px-6">
              <div className="flex justify-center mb-4">
                <div className="p-2 sm:p-3 bg-orange-100 dark:bg-orange-900/20 rounded-lg">
                  <Shield className="w-5 h-5 sm:w-6 sm:h-6 text-orange-600" />
                </div>
              </div>
              
              <CardTitle className="text-xl sm:text-2xl">Sign In to Your Account</CardTitle>
              <CardDescription className="text-sm sm:text-base">
                Access your DTF optimization dashboard
              </CardDescription>
            </CardHeader>
            
            <CardContent className="px-4 sm:px-6">
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3 sm:space-y-4">
                  <FormField
                    control={form.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="flex items-center gap-2">
                          <Mail className="w-4 h-4" />
                          Email Address
                        </FormLabel>
                        <FormControl>
                          <Input 
                            type="email" 
                            placeholder="john@printshop.com" 
                            {...field}
                            data-testid="input-login-email"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="password"
                    render={({ field }) => (
                      <FormItem>
                        <div className="flex items-center justify-between">
                          <FormLabel className="flex items-center gap-2">
                            <Lock className="w-4 h-4" />
                            Password
                          </FormLabel>
                          <Link 
                            href="/forgot-password" 
                            className="text-sm text-orange-600 hover:text-orange-700"
                            data-testid="link-forgot-password"
                          >
                            Forgot password?
                          </Link>
                        </div>
                        <FormControl>
                          <Input 
                            type="password" 
                            placeholder="Enter your password" 
                            {...field}
                            data-testid="input-login-password"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <Button 
                    type="submit" 
                    className="w-full bg-orange-500 hover:bg-orange-600 text-white py-3 text-lg font-semibold"
                    disabled={loginMutation.isPending}
                    data-testid="button-sign-in"
                  >
                    {loginMutation.isPending ? "Signing In..." : "Sign In"}
                  </Button>
                </form>
              </Form>
              
              <div className="mt-6">
                <div className="text-center">
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                    Don't have an account yet?
                  </p>
                  <Link href="/register">
                    <Button 
                      variant="outline" 
                      className="w-full border-2 border-orange-500 text-orange-500 hover:bg-orange-500 hover:text-white"
                      data-testid="button-create-account"
                    >
                      Create Free Account
                    </Button>
                  </Link>
                </div>
              </div>
            </CardContent>
            
            <CardFooter className="text-center">
              <div className="w-full">
                <Separator className="mb-4" />
                <Badge className="bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300">
                  <Shield className="w-3 h-3 mr-1" />
                  Secure Login - Your data is protected
                </Badge>
              </div>
            </CardFooter>
          </Card>
          
          {/* Mobile Benefits - Visible on small screens */}
          <div className="lg:hidden mt-8">
            <Card className="bg-white/70 dark:bg-gray-900/70 backdrop-blur">
              <CardContent className="p-6">
                <div className="text-center mb-4">
                  <h3 className="font-semibold text-gray-900 dark:text-white">
                    Trusted by 500+ Print Shops
                  </h3>
                  <p className="text-sm text-gray-600 dark:text-gray-300">
                    Save 25% on material costs with AI-powered optimization
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
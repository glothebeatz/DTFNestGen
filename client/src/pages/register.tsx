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
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { 
  CheckCircle, 
  Shield, 
  Users, 
  ArrowLeft,
  Mail,
  Building,
  User,
  Lock,
  Zap
} from "lucide-react";

// Registration form schema with business information
const registerSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  confirmPassword: z.string(),
  fullName: z.string().min(2, "Full name must be at least 2 characters"),
  companyName: z.string().min(2, "Company name must be at least 2 characters"),
  phoneNumber: z.string().min(10, "Please enter a valid phone number"),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

type RegisterForm = z.infer<typeof registerSchema>;

function RegistrationBenefits() {
  const benefits = [
    {
      icon: <Zap className="w-5 h-5 text-orange-500" />,
      title: "Instant Setup",
      description: "Start optimizing DTF layouts in under 2 minutes"
    },
    {
      icon: <Shield className="w-5 h-5 text-green-500" />,
      title: "14-Day Free Trial",
      description: "Full access to all features, no credit card required"
    },
    {
      icon: <Users className="w-5 h-5 text-blue-500" />,
      title: "Expert Support",
      description: "Get help from our DTF optimization specialists"
    }
  ];

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
          Join 500+ Print Shops
        </h2>
        <p className="text-gray-600 dark:text-gray-300">
          Start saving 25% on material costs today
        </p>
      </div>
      
      <div className="space-y-4">
        {benefits.map((benefit, index) => (
          <div key={index} className="flex items-start gap-3">
            <div className="p-2 bg-gray-50 dark:bg-gray-800 rounded-lg flex-shrink-0">
              {benefit.icon}
            </div>
            <div>
              <h3 className="font-semibold text-gray-900 dark:text-white">
                {benefit.title}
              </h3>
              <p className="text-sm text-gray-600 dark:text-gray-300">
                {benefit.description}
              </p>
            </div>
          </div>
        ))}
      </div>
      
      <div className="bg-gradient-to-r from-green-50 to-blue-50 dark:from-green-900/20 dark:to-blue-900/20 p-4 rounded-lg">
        <div className="flex items-center gap-2 mb-2">
          <CheckCircle className="w-5 h-5 text-green-500" />
          <span className="font-semibold text-gray-900 dark:text-white">
            30-Day Money-Back Guarantee
          </span>
        </div>
        <p className="text-sm text-gray-600 dark:text-gray-300">
          Not satisfied? Get a full refund, no questions asked.
        </p>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const { checkAuth } = useAuth();
  
  const form = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      email: "",
      password: "",
      confirmPassword: "",
      fullName: "",
      companyName: "",
      phoneNumber: "",
    },
  });

  const registerMutation = useMutation({
    mutationFn: async (data: Omit<RegisterForm, "confirmPassword">) => {
      const response = await apiRequest("POST", "/api/auth/register", data);
      return response.json();
    },
    onSuccess: (data) => {
      // Store session token from registration response
      if (data.sessionToken) {
        localStorage.setItem("sessionToken", data.sessionToken);
      }
      
      toast({
        title: "Registration Successful!",
        description: "Welcome to DTF Auto-Nesting Pro. Your free trial has started.",
      });
      
      // Check auth to update context, then navigate
      checkAuth();
      navigate("/dashboard");
    },
    onError: (error: any) => {
      toast({
        title: "Registration Failed",
        description: error.message || "Something went wrong. Please try again.",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: RegisterForm) => {
    const { confirmPassword, ...registrationData } = data;
    registerMutation.mutate(registrationData);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-blue-950 dark:to-indigo-900 flex items-center justify-center p-4">
      <div className="w-full max-w-6xl grid lg:grid-cols-2 gap-8 lg:gap-12 items-center">
        {/* Left Side - Benefits and Branding */}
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
                Professional DTF optimization software trusted by print shops worldwide
              </p>
            </div>
            
            <RegistrationBenefits />
          </div>
        </div>
        
        {/* Right Side - Registration Form */}
        <div className="w-full max-w-md mx-auto">
          <Card className="bg-white dark:bg-gray-900 shadow-2xl">
            <CardHeader className="text-center px-4 sm:px-6">
              <div className="flex justify-center mb-4">
                <Badge className="bg-orange-100 text-orange-700 dark:bg-orange-900 dark:text-orange-300">
                  <Shield className="w-4 h-4 mr-2" />
                  14-Day Free Trial
                </Badge>
              </div>
              
              <CardTitle className="text-xl sm:text-2xl">Create Your Account</CardTitle>
              <CardDescription className="text-sm sm:text-base">
                Start saving on DTF material costs in under 2 minutes
              </CardDescription>
            </CardHeader>
            
            <CardContent className="px-4 sm:px-6">
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3 sm:space-y-4">
                  {/* Personal Information */}
                  <div className="space-y-4">
                    <div className="text-sm font-medium text-gray-900 dark:text-white flex items-center gap-2">
                      <User className="w-4 h-4" />
                      Personal Information
                    </div>
                    
                    <FormField
                      control={form.control}
                      name="fullName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Full Name</FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="John Smith" 
                              {...field}
                              data-testid="input-full-name"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="email"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Email Address</FormLabel>
                          <FormControl>
                            <Input 
                              type="email" 
                              placeholder="john@printshop.com" 
                              {...field}
                              data-testid="input-email"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  
                  <Separator />
                  
                  {/* Business Information */}
                  <div className="space-y-4">
                    <div className="text-sm font-medium text-gray-900 dark:text-white flex items-center gap-2">
                      <Building className="w-4 h-4" />
                      Business Information
                    </div>
                    
                    <FormField
                      control={form.control}
                      name="companyName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Company Name</FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="PrintPro Solutions" 
                              {...field}
                              data-testid="input-company-name"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="phoneNumber"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Phone Number</FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="(555) 123-4567" 
                              {...field}
                              data-testid="input-phone-number"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  
                  <Separator />
                  
                  {/* Password Section */}
                  <div className="space-y-4">
                    <div className="text-sm font-medium text-gray-900 dark:text-white flex items-center gap-2">
                      <Lock className="w-4 h-4" />
                      Account Security
                    </div>
                    
                    <FormField
                      control={form.control}
                      name="password"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Password</FormLabel>
                          <FormControl>
                            <Input 
                              type="password" 
                              placeholder="Minimum 8 characters" 
                              {...field}
                              data-testid="input-password"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="confirmPassword"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Confirm Password</FormLabel>
                          <FormControl>
                            <Input 
                              type="password" 
                              placeholder="Confirm your password" 
                              {...field}
                              data-testid="input-confirm-password"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  
                  <Button 
                    type="submit" 
                    className="w-full bg-orange-500 hover:bg-orange-600 text-white py-3 text-lg font-semibold"
                    disabled={registerMutation.isPending}
                    data-testid="button-create-account"
                  >
                    {registerMutation.isPending ? "Creating Account..." : "Start Free Trial"}
                  </Button>
                </form>
              </Form>
            </CardContent>
            
            <CardFooter className="text-center">
              <div className="w-full space-y-4">
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  By creating an account, you agree to our Terms of Service and Privacy Policy
                </p>
                
                <Separator />
                
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Already have an account?{" "}
                  <Link 
                    href="/login" 
                    className="text-orange-600 hover:text-orange-700 font-medium"
                    data-testid="link-login"
                  >
                    Sign in here
                  </Link>
                </p>
              </div>
            </CardFooter>
          </Card>
        </div>
      </div>
    </div>
  );
}
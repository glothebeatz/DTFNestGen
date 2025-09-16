import { useState } from "react";
import { useLocation } from "wouter";
import { useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { ModernAuthPage } from "@/components/modern/ModernAuthPage";
import { AuthService } from "@/services/AuthService";

const RegisterPageModern = () => {
  const [, navigate] = useLocation();
  const { login } = useAuth();
  const { toast } = useToast();

  const registerMutation = useMutation({
    mutationFn: async (data: { email: string; password: string; name: string }) => {
      return await AuthService.register({
        email: data.email,
        password: data.password,
        firstName: "User", // Default since we only collect business name
        lastName: "Account", // Default since we only collect business name  
        companyName: data.name
      });
    },
    onSuccess: (data) => {
      login(data.user, data.sessionToken || data.token || '');
      toast({
        title: "Welcome to DTF Pro!",
        description: "Your account has been created successfully."
      });
      navigate('/app');
    },
    onError: (error: Error) => {
      toast({
        title: "Registration failed",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  const handleAuth = async (data: { email: string; password: string; name?: string }) => {
    if (!data.name) {
      throw new Error('Business name is required for registration');
    }
    await registerMutation.mutateAsync({
      email: data.email,
      password: data.password,
      name: data.name
    });
  };

  const handleModeChange = (mode: 'signin' | 'signup') => {
    if (mode === 'signin') {
      navigate('/login');
    }
  };

  return (
    <ModernAuthPage
      mode="signup"
      onModeChange={handleModeChange}
      onSubmit={handleAuth}
    />
  );
};

export default RegisterPageModern;
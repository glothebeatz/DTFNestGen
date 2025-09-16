import { useState } from "react";
import { useLocation } from "wouter";
import { useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { ModernAuthPage } from "@/components/modern/ModernAuthPage";
import { AuthService } from "@/services/AuthService";

const LoginPageModern = () => {
  const [, navigate] = useLocation();
  const { login } = useAuth();
  const { toast } = useToast();

  const loginMutation = useMutation({
    mutationFn: async (data: { email: string; password: string }) => {
      return await AuthService.login(data);
    },
    onSuccess: (data) => {
      if (data.user && (data.sessionToken || data.token)) {
        login(data.user, data.sessionToken || data.token || '');
      }
      toast({
        title: "Welcome back!",
        description: "Successfully logged in to your account."
      });
      navigate('/app');
    },
    onError: (error: Error) => {
      toast({
        title: "Login failed",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  const handleAuth = async (data: { email: string; password: string; name?: string }) => {
    await loginMutation.mutateAsync({
      email: data.email,
      password: data.password
    });
  };

  const handleModeChange = (mode: 'signin' | 'signup') => {
    if (mode === 'signup') {
      navigate('/register');
    }
  };

  return (
    <ModernAuthPage
      mode="signin"
      onModeChange={handleModeChange}
      onSubmit={handleAuth}
    />
  );
};

export default LoginPageModern;
import { useState } from "react";
import { useLocation } from "wouter";
import { useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { ModernAuthPage } from "@/components/modern/ModernAuthPage";

const LoginPageModern = () => {
  const [, navigate] = useLocation();
  const { login } = useAuth();
  const { toast } = useToast();

  const loginMutation = useMutation({
    mutationFn: async (data: { email: string; password: string }) => {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Login failed');
      }

      return response.json();
    },
    onSuccess: (data) => {
      login(data.user, data.sessionToken);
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
    try {
      // Ensure all form data is properly typed as strings
      const loginData = {
        email: String(data.email || '').trim(),
        password: String(data.password || '').trim()
      };

      // Validate before sending
      if (!loginData.email || !loginData.password) {
        throw new Error('Email and password are required');
      }

      // Validate email format
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(loginData.email)) {
        throw new Error('Please enter a valid email address');
      }

      // Additional validation to ensure data types
      if (typeof loginData.email !== 'string' || typeof loginData.password !== 'string') {
        throw new Error('Invalid data format');
      }

      await loginMutation.mutateAsync(loginData);
    } catch (error) {
      console.error('Login validation error:', error);
      throw error;
    }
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
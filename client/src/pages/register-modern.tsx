import { useState } from "react";
import { useLocation } from "wouter";
import { useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { ModernAuthPage } from "@/components/modern/ModernAuthPage";

const RegisterPageModern = () => {
  const [, navigate] = useLocation();
  const { login } = useAuth();
  const { toast } = useToast();

  const registerMutation = useMutation({
    mutationFn: async (data: { email: string; password: string; name: string }) => {
      // Ensure all data is properly serialized as strings
      const registrationData = {
        email: String(data.email || '').trim(),
        password: String(data.password || '').trim(),
        businessName: String(data.name || '').trim(),
        businessType: 'print_shop',
        location: 'Unknown'
      };

      // Validate data before sending
      if (!registrationData.email || !registrationData.password || !registrationData.businessName) {
        throw new Error('All fields are required');
      }

      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(registrationData)
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Registration failed');
      }

      return response.json();
    },
    onSuccess: (data) => {
      login(data.user, data.sessionToken);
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
    try {
      // Ensure all form data is properly typed as strings
      const registrationData = {
        email: String(data.email || '').trim(),
        password: String(data.password || '').trim(),
        name: String(data.name || '').trim()
      };

      // Validate before processing
      if (!registrationData.email || !registrationData.password || !registrationData.name) {
        throw new Error('All fields are required for registration');
      }

      // Validate email format
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(registrationData.email)) {
        throw new Error('Please enter a valid email address');
      }

      // Password validation
      if (registrationData.password.length < 6) {
        throw new Error('Password must be at least 6 characters long');
      }

      // Additional validation to ensure data types
      if (typeof registrationData.email !== 'string' ||
          typeof registrationData.password !== 'string' ||
          typeof registrationData.name !== 'string') {
        throw new Error('Invalid data format');
      }

      await registerMutation.mutateAsync(registrationData);
    } catch (error) {
      console.error('Registration validation error:', error);
      throw error;
    }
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
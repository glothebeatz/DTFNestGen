import React, { useState } from 'react';
import {
  Palette,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Zap,
  Shield,
  Sparkles
} from "lucide-react";

interface ModernAuthPageProps {
  mode: 'signin' | 'signup';
  onModeChange: (mode: 'signin' | 'signup') => void;
  onSubmit: (data: { email: string; password: string; name?: string }) => void;
}

export const ModernAuthPage: React.FC<ModernAuthPageProps> = ({
  mode,
  onModeChange,
  onSubmit
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(''); // Clear previous errors

    try {
      // Ensure all values are properly converted to strings
      const formData = {
        email: String(email || '').trim(),
        password: String(password || '').trim(),
        ...(mode === 'signup' && { name: String(name || '').trim() })
      };

      // Basic client-side validation
      if (!formData.email || !formData.password) {
        throw new Error('Email and password are required');
      }

      if (mode === 'signup' && !formData.name) {
        throw new Error('Business name is required for registration');
      }

      // Validate email format
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(formData.email)) {
        throw new Error('Please enter a valid email address');
      }

      // Password validation
      if (formData.password.length < 6) {
        throw new Error('Password must be at least 6 characters long');
      }

      console.log('Form data being submitted:', {
        email: formData.email,
        password: '***',
        name: mode === 'signup' ? formData.name : 'N/A'
      });

      await onSubmit(formData);
    } catch (error) {
      console.error('Auth error:', error);
      const errorMessage = error instanceof Error ? error.message : 'An unexpected error occurred';
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-bs-bg-primary flex">
      {/* Left Side - Branding */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-bs-blue-primary to-bs-purple-accent p-12 flex-col justify-between text-white">
        <div>
          {/* Logo */}
          <div className="bs-flex bs-items-center bs-gap-3 mb-12">
            <div className="bs-flex bs-items-center bs-justify-center w-10 h-10 bg-white bg-opacity-20 rounded-xl backdrop-blur">
              <Palette className="w-6 h-6" />
            </div>
            <span className="text-2xl font-bold">DTF Auto-Nesting Pro</span>
          </div>

          {/* Features */}
          <div className="space-y-6">
            <div className="bs-flex bs-items-center bs-gap-4">
              <div className="bs-flex bs-items-center bs-justify-center w-8 h-8 bg-white bg-opacity-20 rounded-lg">
                <Zap className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-semibold">AI-Powered Optimization</h3>
                <p className="text-white text-opacity-80 text-sm">Save 15-25% on material costs with intelligent nesting algorithms</p>
              </div>
            </div>

            <div className="bs-flex bs-items-center bs-gap-4">
              <div className="bs-flex bs-items-center bs-justify-center w-8 h-8 bg-white bg-opacity-20 rounded-lg">
                <Shield className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-semibold">Production Ready</h3>
                <p className="text-white text-opacity-80 text-sm">Export high-resolution PDFs with cut lines for professional printing</p>
              </div>
            </div>

            <div className="bs-flex bs-items-center bs-gap-4">
              <div className="bs-flex bs-items-center bs-justify-center w-8 h-8 bg-white bg-opacity-20 rounded-lg">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-semibold">Real-time Analytics</h3>
                <p className="text-white text-opacity-80 text-sm">Track material usage, costs, and savings with detailed reporting</p>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Quote */}
        <div className="border-l-4 border-white border-opacity-30 pl-6">
          <p className="text-lg font-medium mb-2">
            "Reduced our material waste by 30% in the first month. Game changer for our print shop."
          </p>
          <p className="text-white text-opacity-80">— Sarah Chen, PrintPro Studios</p>
        </div>
      </div>

      {/* Right Side - Auth Form */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-md">
          <div className="bs-card border-0 bg-bs-bg-secondary shadow-2xl">
            <div className="p-8">
              {/* Header */}
              <div className="text-center mb-8">
                <div className="bs-flex bs-items-center bs-justify-center w-12 h-12 bg-gradient-to-br from-bs-blue-primary to-bs-purple-accent rounded-xl mx-auto mb-4">
                  <Palette className="w-6 h-6 text-white" />
                </div>
                <h1 className="bs-text-title mb-2">
                  {mode === 'signin' ? 'Welcome back' : 'Get started today'}
                </h1>
                <p className="bs-text-body">
                  {mode === 'signin'
                    ? 'Sign in to your DTF Pro account'
                    : 'Start optimizing your DTF layouts'
                  }
                </p>
              </div>

              {/* Error Banner */}
              {error && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 text-red-500">⚠️</div>
                    <span className="text-sm text-red-700">{error}</span>
                    <button
                      type="button"
                      onClick={() => setError('')}
                      className="ml-auto text-red-500 hover:text-red-700"
                      aria-label="Dismiss error"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              )}

              {/* Form */}
              <form onSubmit={handleSubmit} className="space-y-4">
                {mode === 'signup' && (
                  <div className="bs-form-group">
                    <label className="bs-form-label">Business Name</label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(String(e.target.value))}
                      className={`bs-input ${loading ? 'opacity-60 cursor-not-allowed' : ''}`}
                      placeholder="Enter your business name"
                      required
                      disabled={loading}
                    />
                  </div>
                )}

                <div className="bs-form-group">
                  <label className="bs-form-label">Email Address</label>
                  <div className="relative">
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(String(e.target.value))}
                      className={`bs-input pl-10 ${loading ? 'opacity-60 cursor-not-allowed' : ''}`}
                      placeholder="Enter your email"
                      required
                      disabled={loading}
                    />
                    <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-bs-text-muted" />
                  </div>
                </div>

                <div className="bs-form-group">
                  <label className="bs-form-label">Password</label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(String(e.target.value))}
                      className={`bs-input pl-10 pr-10 ${loading ? 'opacity-60 cursor-not-allowed' : ''}`}
                      placeholder="Enter your password"
                      required
                      disabled={loading}
                    />
                    <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-bs-text-muted" />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 text-bs-text-muted hover:text-bs-text-secondary"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {mode === 'signin' && (
                  <div className="bs-flex bs-justify-between bs-items-center">
                    <label className="bs-flex bs-items-center bs-gap-2">
                      <input type="checkbox" className="rounded" />
                      <span className="bs-text-caption">Remember me</span>
                    </label>
                    <button type="button" className="bs-text-caption text-bs-blue-primary hover:underline">
                      Forgot password?
                    </button>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className={`bs-btn bs-btn-primary bs-btn-full bs-btn-lg ${loading ? 'opacity-60 cursor-not-allowed' : 'hover:bg-opacity-90 active:scale-95'} transition-all duration-200`}
                >
                  {loading ? (
                    <div className="flex items-center justify-center gap-2">
                      <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>{mode === 'signin' ? 'Signing In...' : 'Creating Account...'}</span>
                    </div>
                  ) : (
                    <>
                      {mode === 'signin' ? 'Sign In' : 'Create Account'}
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>

              {/* Footer */}
              <div className="mt-6 text-center">
                <p className="bs-text-body">
                  {mode === 'signin' ? "Don't have an account?" : "Already have an account?"}
                  <button
                    type="button"
                    onClick={() => onModeChange(mode === 'signin' ? 'signup' : 'signin')}
                    className="ml-2 text-bs-blue-primary hover:underline font-medium"
                  >
                    {mode === 'signin' ? 'Sign up' : 'Sign in'}
                  </button>
                </p>
              </div>

              {mode === 'signup' && (
                <div className="mt-4 p-3 bg-bs-bg-accent rounded-lg border border-bs-border-subtle">
                  <p className="bs-text-caption text-center text-bs-text-muted">
                    By creating an account, you agree to our{' '}
                    <a href="#" className="text-bs-blue-primary hover:underline">Terms</a>
                    {' '}and{' '}
                    <a href="#" className="text-bs-blue-primary hover:underline">Privacy Policy</a>
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Trial Banner */}
          <div className="mt-6 p-4 bg-gradient-to-r from-bs-green-success to-emerald-500 rounded-lg text-white text-center">
            <h3 className="font-semibold mb-1">Start your 14-day free trial</h3>
            <p className="text-sm text-white text-opacity-90">
              No credit card required • Cancel anytime • Full access to Pro features
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
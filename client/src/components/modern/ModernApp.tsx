import React, { useState } from 'react';
import { ModernHeader } from './ModernHeader';
import { ModernDTFWorkspace } from './ModernDTFWorkspace';
import { ModernAuthPage } from './ModernAuthPage';

type ViewType = 'auth' | 'dashboard' | 'nesting' | 'jobs';
type AuthMode = 'signin' | 'signup';

export const ModernApp: React.FC = () => {
  const [currentView, setCurrentView] = useState<ViewType>('nesting'); // Start with nesting for demo
  const [authMode, setAuthMode] = useState<AuthMode>('signin');
  const [user, setUser] = useState<{ name: string; email: string } | null>({
    name: 'John Doe',
    email: 'john@printshop.com'
  }); // Mock user for demo

  const handleAuth = async (data: { email: string; password: string; name?: string }) => {
    // Mock authentication
    console.log('Auth data:', data);
    setUser({
      name: data.name || 'User',
      email: data.email
    });
    setCurrentView('nesting');
  };

  const handleViewChange = (view: 'dashboard' | 'nesting' | 'jobs') => {
    setCurrentView(view);
  };

  // Show auth page if not authenticated
  if (!user) {
    return (
      <ModernAuthPage
        mode={authMode}
        onModeChange={setAuthMode}
        onSubmit={handleAuth}
      />
    );
  }

  return (
    <div className="min-h-screen bg-bs-bg-primary">
      {/* Modern Header */}
      <ModernHeader
        currentView={currentView as 'dashboard' | 'nesting' | 'jobs'}
        onViewChange={handleViewChange}
        user={user}
      />

      {/* Main Content */}
      {currentView === 'nesting' && <ModernDTFWorkspace />}
      {currentView === 'dashboard' && (
        <div className="bs-main-workspace p-8">
          <div className="bs-card max-w-md mx-auto text-center">
            <h2 className="bs-text-title mb-4">Dashboard</h2>
            <p className="bs-text-body">Dashboard view coming soon...</p>
          </div>
        </div>
      )}
      {currentView === 'jobs' && (
        <div className="bs-main-workspace p-8">
          <div className="bs-card max-w-md mx-auto text-center">
            <h2 className="bs-text-title mb-4">Job Queue</h2>
            <p className="bs-text-body">Job queue view coming soon...</p>
          </div>
        </div>
      )}
    </div>
  );
};
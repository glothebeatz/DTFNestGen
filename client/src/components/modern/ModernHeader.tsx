import React from 'react';
import { Button } from "@/components/ui/button";
import {
  BarChart3,
  Palette,
  ClipboardList,
  User,
  Zap,
  Settings
} from "lucide-react";

interface ModernHeaderProps {
  currentView: 'dashboard' | 'nesting' | 'jobs';
  onViewChange: (view: 'dashboard' | 'nesting' | 'jobs') => void;
  user?: {
    name: string;
    email: string;
  };
}

export const ModernHeader: React.FC<ModernHeaderProps> = ({
  currentView,
  onViewChange,
  user
}) => {
  return (
    <header className="bs-header">
      <div className="bs-flex bs-items-center bs-gap-4">
        {/* Brand Section */}
        <div className="bs-flex bs-items-center bs-gap-3">
          <div className="bs-flex bs-items-center bs-justify-center w-8 h-8 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg">
            <Palette className="w-4 h-4 text-white" />
          </div>
          <span className="bs-text-heading font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
            DTF Auto-Nesting Pro
          </span>
        </div>

        {/* Navigation Tabs */}
        <nav className="bs-flex bs-items-center bs-gap-2 ml-8">
          <button
            onClick={() => onViewChange('dashboard')}
            className={`bs-btn ${currentView === 'dashboard' ? 'bs-btn-primary' : 'bs-btn-ghost'}`}
          >
            <BarChart3 className="w-4 h-4" />
            Dashboard
          </button>
          <button
            onClick={() => onViewChange('nesting')}
            className={`bs-btn ${currentView === 'nesting' ? 'bs-btn-primary' : 'bs-btn-ghost'}`}
          >
            <Palette className="w-4 h-4" />
            DTF Nesting
          </button>
          <button
            onClick={() => onViewChange('jobs')}
            className={`bs-btn ${currentView === 'jobs' ? 'bs-btn-primary' : 'bs-btn-ghost'}`}
          >
            <ClipboardList className="w-4 h-4" />
            Job Queue
          </button>
        </nav>
      </div>

      {/* Right Side Actions */}
      <div className="bs-flex bs-items-center bs-gap-3">
        {/* User Info */}
        {user && (
          <div className="bs-flex bs-items-center bs-gap-2 px-3 py-1.5 bg-bs-bg-accent rounded-lg border border-bs-border-subtle">
            <User className="w-4 h-4 text-bs-text-muted" />
            <span className="bs-text-body font-medium">{user.name}</span>
          </div>
        )}

        {/* Settings */}
        <button className="bs-btn-icon">
          <Settings className="w-4 h-4" />
        </button>

        {/* Upgrade Button */}
        <button className="bs-btn bs-btn-warning">
          <Zap className="w-4 h-4" />
          Upgrade Pro
        </button>
      </div>
    </header>
  );
};
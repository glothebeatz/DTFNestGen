import React from 'react';
import { useLocation } from "wouter";
import {
  BarChart3,
  Palette,
  ClipboardList,
  User,
  Zap,
  PrinterIcon
} from "lucide-react";

interface VerticalSidebarProps {
  currentView: 'dashboard' | 'nesting' | 'jobs' | 'reports';
  onViewChange: (view: 'dashboard' | 'nesting' | 'jobs' | 'reports') => void;
  user?: {
    name: string;
    email: string;
  };
}

export const VerticalSidebar: React.FC<VerticalSidebarProps> = ({
  currentView,
  onViewChange,
  user
}) => {
  return (
    <div className="sidebar-vertical">
      {/* Brand Section */}
      <div className="brand-section">
        <div className="logo-container">
          <div className="logo-icon">
            <Palette className="w-5 h-5 text-white" />
          </div>
          <span className="brand-text">DTF Auto-Nesting Pro</span>
        </div>
      </div>

      {/* Navigation Menu */}
      <nav className="nav-menu">
        <button
          onClick={() => onViewChange('dashboard')}
          className={`nav-item ${currentView === 'dashboard' ? 'active' : ''}`}
        >
          <BarChart3 className="nav-icon" size={20} />
          <span className="nav-text">Dashboard</span>
        </button>

        <button
          onClick={() => onViewChange('nesting')}
          className={`nav-item ${currentView === 'nesting' ? 'active' : ''}`}
        >
          <Palette className="nav-icon" size={20} />
          <span className="nav-text">DTF Nesting</span>
        </button>

        <button
          onClick={() => onViewChange('jobs')}
          className={`nav-item ${currentView === 'jobs' ? 'active' : ''}`}
        >
          <ClipboardList className="nav-icon" size={20} />
          <span className="nav-text">Job Queue</span>
        </button>

        <button
          onClick={() => onViewChange('reports')}
          className={`nav-item ${currentView === 'reports' ? 'active' : ''}`}
        >
          <PrinterIcon className="nav-icon" size={20} />
          <span className="nav-text">Gio prints</span>
        </button>
      </nav>

      {/* Bottom Section */}
      <div className="sidebar-footer">
        {/* User Section */}
        {user && (
          <div className="user-section">
            <div className="user-avatar">
              {user.name.charAt(0).toUpperCase()}
            </div>
            <div className="user-info">
              <span className="user-text">{user.name}</span>
              <span className="user-status">Free Plan</span>
            </div>
          </div>
        )}

        {/* Upgrade Button */}
        <button className="upgrade-btn">
          <Zap className="upgrade-icon" size={16} />
          <span className="upgrade-text">Upgrade Pro</span>
        </button>
      </div>
    </div>
  );
};
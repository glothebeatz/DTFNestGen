import React, { useState, useEffect } from 'react';
import { useLocation } from "wouter";
import {
  BarChart3,
  Palette,
  ClipboardList,
  User,
  Zap,
  PrinterIcon,
  Menu,
  X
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
  const [isCollapsed, setIsCollapsed] = useState(false);

  // Auto-collapse on smaller screens
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 1024) {
        setIsCollapsed(true);
      } else {
        setIsCollapsed(false);
      }
    };

    // Set initial state
    handleResize();

    // Add event listener
    window.addEventListener('resize', handleResize);

    // Cleanup
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const toggleCollapse = () => {
    setIsCollapsed(!isCollapsed);
  };

  return (
    <div className={`sidebar-vertical ${isCollapsed ? 'collapsed' : ''}`}>
      {/* Brand Section */}
      <div className="brand-section">
        <div className="logo-container">
          <div className="logo-icon">
            <Palette className="w-5 h-5 text-white" />
          </div>
          {!isCollapsed && <span className="brand-text">DTF Auto-Nesting Pro</span>}
        </div>
        <button 
          onClick={toggleCollapse}
          className="collapse-toggle"
          title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {isCollapsed ? <Menu size={18} /> : <X size={18} />}
        </button>
      </div>

      {/* Navigation Menu */}
      <nav className="nav-menu">
        <button
          onClick={() => onViewChange('dashboard')}
          className={`nav-item ${currentView === 'dashboard' ? 'active' : ''}`}
          title="Dashboard"
        >
          <BarChart3 className="nav-icon" size={20} />
          {!isCollapsed && <span className="nav-text">Dashboard</span>}
        </button>

        <button
          onClick={() => onViewChange('nesting')}
          className={`nav-item ${currentView === 'nesting' ? 'active' : ''}`}
          title="DTF Nesting"
        >
          <Palette className="nav-icon" size={20} />
          {!isCollapsed && <span className="nav-text">DTF Nesting</span>}
        </button>

        <button
          onClick={() => onViewChange('jobs')}
          className={`nav-item ${currentView === 'jobs' ? 'active' : ''}`}
          title="Job Queue"
        >
          <ClipboardList className="nav-icon" size={20} />
          {!isCollapsed && <span className="nav-text">Job Queue</span>}
        </button>

        <button
          onClick={() => onViewChange('reports')}
          className={`nav-item ${currentView === 'reports' ? 'active' : ''}`}
          title="Gio prints"
        >
          <PrinterIcon className="nav-icon" size={20} />
          {!isCollapsed && <span className="nav-text">Gio prints</span>}
        </button>
      </nav>

      {/* Bottom Section */}
      <div className="sidebar-footer">
        {/* User Section */}
        {user && (
          <div className="user-section" title={isCollapsed ? user.name : ''}>
            <div className="user-avatar">
              {user.name.charAt(0).toUpperCase()}
            </div>
            {!isCollapsed && (
              <div className="user-info">
                <span className="user-text">{user.name}</span>
                <span className="user-status">Free Plan</span>
              </div>
            )}
          </div>
        )}

        {/* Upgrade Button */}
        <button className="upgrade-btn" title={isCollapsed ? "Upgrade Pro" : ''}>
          <Zap className="upgrade-icon" size={16} />
          {!isCollapsed && <span className="upgrade-text">Upgrade Pro</span>}
        </button>
      </div>
    </div>
  );
};
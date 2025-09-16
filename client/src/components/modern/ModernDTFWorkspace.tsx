import React, { useState } from 'react';
import {
  Upload,
  Download,
  Zap,
  ZoomIn,
  ZoomOut,
  Maximize,
  Settings,
  RotateCw,
  Grid3X3,
  ChevronDown
} from "lucide-react";
import { ModernSidebar } from './ModernSidebar';
import { ModernPropertiesPanel } from './ModernPropertiesPanel';

interface ModernDTFWorkspaceProps {
  // Add your existing props here
}

export const ModernDTFWorkspace: React.FC<ModernDTFWorkspaceProps> = () => {
  const [selectedAlgorithm, setSelectedAlgorithm] = useState('bottom-left');
  const [spacing, setSpacing] = useState(2);
  const [zoom, setZoom] = useState(100);
  const [snapToGrid, setSnapToGrid] = useState(true);

  return (
    <div className="bs-layout">
      {/* Left Sidebar - Design Library */}
      <ModernSidebar />

      {/* Main Workspace */}
      <div className="bs-main-workspace">
        {/* Modern Toolbar */}
        <div className="bs-toolbar">
          <div className="bs-toolbar-section">
            {/* Canvas Info */}
            <div className="bs-flex bs-items-center bs-gap-2">
              <span className="bs-text-caption font-medium text-bs-text-muted">Canvas</span>
              <div className="bs-flex bs-items-center bs-gap-1 px-2 py-1 bg-bs-bg-accent rounded border border-bs-border-subtle">
                <span className="bs-text-body font-mono">210 × 297mm</span>
                <button className="bs-btn-icon p-1 w-5 h-5">
                  <Settings className="w-3 h-3" />
                </button>
              </div>
            </div>

            <div className="bs-divider" />

            {/* Upload Button */}
            <button className="bs-btn bs-btn-primary">
              <Upload className="w-4 h-4" />
              Upload Designs
            </button>

            {/* Algorithm Selector */}
            <div className="bs-flex bs-items-center bs-gap-2">
              <span className="bs-text-caption font-medium text-bs-text-muted">Algorithm</span>
              <div className="relative">
                <select
                  value={selectedAlgorithm}
                  onChange={(e) => setSelectedAlgorithm(e.target.value)}
                  className="bs-select w-36"
                >
                  <option value="bottom-left">Bottom-Left Fill</option>
                  <option value="best-fit">Best Fit</option>
                  <option value="first-fit">First Fit</option>
                </select>
              </div>
            </div>

            {/* Spacing Control */}
            <div className="bs-flex bs-items-center bs-gap-2">
              <span className="bs-text-caption font-medium text-bs-text-muted">Gap</span>
              <div className="bs-flex bs-items-center bs-gap-1">
                <input
                  type="number"
                  value={spacing}
                  onChange={(e) => setSpacing(Number(e.target.value))}
                  className="bs-input bs-input-number"
                  min="0"
                  max="50"
                  step="0.5"
                />
                <span className="bs-text-caption text-bs-text-muted">mm</span>
              </div>
            </div>

            {/* Auto-Nest Button */}
            <button className="bs-btn bs-btn-warning">
              <Zap className="w-4 h-4" />
              Auto-Nest
            </button>
          </div>

          <div className="bs-toolbar-section">
            {/* View Controls */}
            <div className="bs-flex bs-items-center bs-gap-1">
              <button className="bs-btn-icon">
                <ZoomOut className="w-4 h-4" />
              </button>
              <span className="bs-text-caption font-mono text-bs-text-secondary w-12 text-center">
                {zoom}%
              </span>
              <button className="bs-btn-icon">
                <ZoomIn className="w-4 h-4" />
              </button>
            </div>

            <button className="bs-btn-icon" title="Fit to Screen">
              <Maximize className="w-4 h-4" />
            </button>

            <button
              className={`bs-btn-icon ${snapToGrid ? 'bg-bs-blue-primary text-white border-bs-blue-primary' : ''}`}
              title="Snap to Grid"
              onClick={() => setSnapToGrid(!snapToGrid)}
            >
              <Grid3X3 className="w-4 h-4" />
            </button>

            <div className="bs-divider" />

            {/* Export Button */}
            <button className="bs-btn bs-btn-secondary">
              <Download className="w-4 h-4" />
              Export PDF
            </button>
          </div>
        </div>

        {/* Canvas Area */}
        <div className="bs-canvas-workspace">
          <div className="bs-canvas-container">
            <div
              className="bs-canvas-element"
              style={{
                width: `${210 * zoom / 100 * 3}px`,
                height: `${297 * zoom / 100 * 3}px`
              }}
            >
              {/* Empty State */}
              <div className="bs-empty-state">
                <div className="bs-empty-state-icon">
                  <Upload className="w-16 h-16 mx-auto" />
                </div>
                <h3 className="bs-empty-state-title">
                  Ready for Your Designs
                </h3>
                <p className="bs-empty-state-text">
                  Upload PNG, JPG, or SVG files to start optimizing your DTF layouts.
                  Drag & drop files here or use the Upload button.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Sidebar - Properties Panel */}
      <ModernPropertiesPanel />
    </div>
  );
};
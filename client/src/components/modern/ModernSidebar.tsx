import React from 'react';
import {
  FolderOpen,
  Image,
  Search,
  Tag,
  Filter,
  Plus,
  MoreHorizontal
} from "lucide-react";

export const ModernSidebar: React.FC = () => {
  const designs = [
    { id: '1', name: 'Logo Design A', size: '120×80mm', type: 'png', category: 'logos' },
    { id: '2', name: 'Text Design B', size: '150×50mm', type: 'svg', category: 'text' },
    { id: '3', name: 'Pattern C', size: '100×100mm', type: 'jpg', category: 'patterns' }
  ];

  return (
    <div className="bs-sidebar-left">
      {/* Design Library Header */}
      <div className="bs-card">
        <div className="bs-card-header">
          <h2 className="bs-card-title">
            <FolderOpen className="w-4 h-4" />
            Design Library
          </h2>
          <button className="bs-btn-icon bs-btn-sm">
            <Plus className="w-4 h-4" />
          </button>
        </div>

        {/* Search */}
        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-bs-text-muted" />
          <input
            type="text"
            placeholder="Search designs..."
            className="bs-input pl-10"
          />
        </div>

        {/* Quick Filters */}
        <div className="bs-flex bs-flex-wrap bs-gap-2 mb-4">
          <button className="bs-btn bs-btn-sm bs-btn-ghost">
            <Tag className="w-3 h-3" />
            All
          </button>
          <button className="bs-btn bs-btn-sm bs-btn-secondary">
            <Tag className="w-3 h-3" />
            Recent
          </button>
          <button className="bs-btn bs-btn-sm bs-btn-ghost">
            <Filter className="w-3 h-3" />
            Logos
          </button>
        </div>
      </div>

      {/* Design List */}
      <div className="space-y-3">
        {designs.map((design) => (
          <div key={design.id} className="bs-card bs-card-hover group cursor-pointer">
            <div className="bs-flex bs-items-center bs-gap-3">
              {/* Design Preview */}
              <div className="w-12 h-12 bg-gradient-to-br from-blue-100 to-purple-100 rounded-lg flex items-center justify-center">
                <Image className="w-6 h-6 text-bs-blue-primary" />
              </div>

              {/* Design Info */}
              <div className="flex-1 min-w-0">
                <h3 className="bs-text-body font-medium text-bs-text-primary truncate">
                  {design.name}
                </h3>
                <p className="bs-text-caption text-bs-text-muted">
                  {design.size} • {design.type.toUpperCase()}
                </p>
                <div className="bs-flex bs-items-center bs-gap-1 mt-1">
                  <Tag className="w-3 h-3 text-bs-text-muted" />
                  <span className="bs-text-caption text-bs-text-muted">
                    {design.category}
                  </span>
                </div>
              </div>

              {/* Actions */}
              <button className="bs-btn-icon bs-btn-sm opacity-0 group-hover:opacity-100 transition-opacity">
                <MoreHorizontal className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Upload Zone */}
      <div className="bs-card mt-6 border-dashed border-2 border-bs-border-medium text-center cursor-pointer hover:border-bs-blue-primary hover:bg-bs-bg-elevated transition-all">
        <div className="py-6">
          <Plus className="w-8 h-8 mx-auto text-bs-text-muted mb-3" />
          <h3 className="bs-text-body font-medium text-bs-text-secondary mb-1">
            Add New Designs
          </h3>
          <p className="bs-text-caption text-bs-text-muted">
            Drag & drop or click to upload
          </p>
        </div>
      </div>
    </div>
  );
};
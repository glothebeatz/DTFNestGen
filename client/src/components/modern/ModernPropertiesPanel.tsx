import React from 'react';
import {
  BarChart3,
  DollarSign,
  Image,
  Info,
  TrendingUp,
  AlertTriangle,
  CheckCircle
} from "lucide-react";

export const ModernPropertiesPanel: React.FC = () => {
  return (
    <div className="bs-sidebar-right">
      {/* Material Efficiency Card */}
      <div className="bs-card">
        <div className="bs-card-header">
          <h3 className="bs-card-title">
            <BarChart3 className="w-4 h-4" />
            Material Efficiency
          </h3>
          <div className="bs-flex bs-items-center bs-gap-1">
            <CheckCircle className="w-4 h-4 text-bs-green-success" />
            <span className="bs-text-caption text-bs-green-success font-medium">Optimal</span>
          </div>
        </div>

        <div className="bs-card-content">
          <div className="bs-metrics-grid">
            <div className="bs-metric">
              <div className="bs-metric-value success">87.3%</div>
              <div className="bs-metric-label">Utilization</div>
            </div>
            <div className="bs-metric">
              <div className="bs-metric-value">156.2</div>
              <div className="bs-metric-label">cm² Used</div>
            </div>
          </div>

          <div className="mt-4 p-3 bg-bs-green-success bg-opacity-10 rounded-lg border border-bs-green-success border-opacity-20">
            <div className="bs-flex bs-items-center bs-gap-2">
              <TrendingUp className="w-4 h-4 text-bs-green-success" />
              <span className="bs-text-body font-medium text-bs-green-success">
                23% improvement vs manual
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Cost Analysis Card */}
      <div className="bs-card">
        <div className="bs-card-header">
          <h3 className="bs-card-title">
            <DollarSign className="w-4 h-4" />
            Cost Breakdown
          </h3>
          <button className="bs-btn-icon bs-btn-sm">
            <Info className="w-4 h-4" />
          </button>
        </div>

        <div className="bs-card-content">
          <div className="bs-cost-list">
            <div className="bs-cost-item">
              <span className="bs-cost-label">DTF Film (0.016m²)</span>
              <span className="bs-cost-value">$0.80</span>
            </div>
            <div className="bs-cost-item">
              <span className="bs-cost-label">CMYK Ink</span>
              <span className="bs-cost-value">$0.24</span>
            </div>
            <div className="bs-cost-item">
              <span className="bs-cost-label">White Ink</span>
              <span className="bs-cost-value">$0.36</span>
            </div>
            <div className="bs-cost-item">
              <span className="bs-cost-label">Powder</span>
              <span className="bs-cost-value">$0.04</span>
            </div>
            <div className="bs-cost-item">
              <span className="bs-cost-label">Setup Cost</span>
              <span className="bs-cost-value">$0.25</span>
            </div>
          </div>

          <div className="bs-cost-total">
            <span className="bs-cost-label font-semibold">Total Cost</span>
            <span className="bs-cost-value font-semibold text-lg">$1.69</span>
          </div>

          <div className="mt-3 p-2 bg-bs-bg-elevated rounded border border-bs-border-subtle">
            <div className="bs-flex bs-justify-between bs-items-center">
              <span className="bs-text-caption text-bs-text-muted">Waste Cost</span>
              <span className="bs-text-caption text-bs-red-error">$0.21</span>
            </div>
            <div className="bs-flex bs-justify-between bs-items-center mt-1">
              <span className="bs-text-caption text-bs-text-muted">Monthly Savings</span>
              <span className="bs-text-caption text-bs-green-success font-medium">$156</span>
            </div>
          </div>
        </div>
      </div>

      {/* Selected Design Card */}
      <div className="bs-card">
        <div className="bs-card-header">
          <h3 className="bs-card-title">
            <Image className="w-4 h-4" />
            Design Properties
          </h3>
        </div>

        <div className="bs-card-content">
          <div className="bs-flex bs-items-center bs-gap-3 mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg"></div>
            <div>
              <h4 className="bs-text-body font-medium text-bs-text-primary">Logo Design A</h4>
              <p className="bs-text-caption text-bs-text-muted">logo-design-a.png</p>
            </div>
          </div>

          <div className="space-y-3">
            <div className="bs-flex bs-justify-between">
              <span className="bs-text-caption text-bs-text-muted">Dimensions</span>
              <span className="bs-text-caption font-mono text-bs-text-secondary">120 × 80mm</span>
            </div>
            <div className="bs-flex bs-justify-between">
              <span className="bs-text-caption text-bs-text-muted">Position</span>
              <span className="bs-text-caption font-mono text-bs-text-secondary">15, 25mm</span>
            </div>
            <div className="bs-flex bs-justify-between">
              <span className="bs-text-caption text-bs-text-muted">Rotation</span>
              <span className="bs-text-caption font-mono text-bs-text-secondary">0°</span>
            </div>
            <div className="bs-flex bs-justify-between">
              <span className="bs-text-caption text-bs-text-muted">Copies</span>
              <span className="bs-text-caption font-mono text-bs-text-secondary">1</span>
            </div>
            <div className="bs-flex bs-justify-between">
              <span className="bs-text-caption text-bs-text-muted">File Size</span>
              <span className="bs-text-caption font-mono text-bs-text-secondary">2.4 KB</span>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-bs-border-subtle">
            <div className="bs-flex bs-gap-2">
              <button className="bs-btn bs-btn-sm bs-btn-secondary bs-btn-full">
                Duplicate
              </button>
              <button className="bs-btn bs-btn-sm bs-btn-ghost bs-btn-full">
                Remove
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Warnings Card */}
      <div className="bs-card">
        <div className="bs-card-header">
          <h3 className="bs-card-title">
            <AlertTriangle className="w-4 h-4 text-bs-orange-warning" />
            Optimization Tips
          </h3>
        </div>

        <div className="bs-card-content">
          <div className="space-y-3">
            <div className="bs-flex bs-items-start bs-gap-3 p-3 bg-bs-orange-warning bg-opacity-10 rounded-lg border border-bs-orange-warning border-opacity-20">
              <AlertTriangle className="w-4 h-4 text-bs-orange-warning mt-0.5 flex-shrink-0" />
              <div>
                <p className="bs-text-caption font-medium text-bs-orange-warning">
                  Gap too large
                </p>
                <p className="bs-text-caption text-bs-text-muted mt-1">
                  Reducing spacing to 1.5mm could improve utilization by 3%
                </p>
              </div>
            </div>

            <div className="bs-flex bs-items-start bs-gap-3 p-3 bg-bs-blue-primary bg-opacity-10 rounded-lg border border-bs-blue-primary border-opacity-20">
              <Info className="w-4 h-4 text-bs-blue-primary mt-0.5 flex-shrink-0" />
              <div>
                <p className="bs-text-caption font-medium text-bs-blue-primary">
                  Try rotation
                </p>
                <p className="bs-text-caption text-bs-text-muted mt-1">
                  Enabling 90° rotation could fit 2 more designs
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
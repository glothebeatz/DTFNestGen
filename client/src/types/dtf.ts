export interface MaterialCosts {
  // DTF Film pricing
  filmCostPerM2: number; // Film cost per square meter
  filmUnit: "m2" | "ft2"; // Unit for film pricing
  
  // Ink costs (per milliliter)
  cyanInkCost: number;
  magentaInkCost: number;
  yellowInkCost: number;
  blackInkCost: number;
  whiteInkCost: number;
  
  // Ink consumption rate (configurable)
  inkMlPerCm2At100: number; // Ink consumption in ml per cm² at 100% coverage (typical: 0.001-0.002)
  
  // Powder cost
  powderCostPerKg: number; // Hot melt adhesive powder
  
  // Labor costs
  setupCostPerJob: number; // Fixed setup cost per job
  processingCostPerHour: number; // Processing time cost
  estimatedProcessingTimePerM2: number; // Minutes per square meter
}

export interface CanvasSettings {
  width: number;
  height: number;
  unit: "mm" | "in";
  materialCostPerCm2: number; // Legacy - kept for backward compatibility
  materialCosts: MaterialCosts;
  spacing: number;
  zoom: number;
  algorithm: "bottom-left" | "best-fit" | "first-fit";
  allowRotation: boolean;
  rotationAngles: number[];
}

export interface DesignPlacement {
  designId: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
}

export interface CostBreakdown {
  // Material costs
  filmCost: number; // DTF film cost
  
  // Ink costs
  cyanInkCost: number;
  magentaInkCost: number;
  yellowInkCost: number;
  blackInkCost: number;
  whiteInkCost: number;
  totalInkCost: number;
  
  // Other costs
  powderCost: number; // Hot melt adhesive powder
  setupCost: number; // Fixed setup cost
  processingCost: number; // Labor/processing time cost
  
  // Totals
  materialCost: number; // Film + powder
  productionCost: number; // Ink + setup + processing
  totalCost: number; // All costs combined
  
  // Waste costs
  wasteFilmCost: number;
  wastePowderCost: number;
  totalWasteCost: number;
}

export interface EfficiencyMetrics {
  utilization: number; // Percentage
  usedArea: number; // mm²
  wasteArea: number; // mm²
  designCount: number;
  totalCopies: number;
  
  // Legacy fields (kept for backward compatibility)
  materialCost: number; // USD - now maps to costBreakdown.totalCost
  wasteCost: number; // USD - now maps to costBreakdown.totalWasteCost
  totalCost: number; // USD - now maps to costBreakdown.totalCost
  savings: number; // USD
  
  // New detailed cost breakdown
  costBreakdown: CostBreakdown;
  
  // Ink coverage estimation (percentage of design area covered by each color)
  inkCoverage: {
    cyan: number;
    magenta: number;
    yellow: number;
    black: number;
    white: number;
  };
}

export interface NestingOptions {
  algorithm: "bottom-left" | "best-fit" | "first-fit";
  allowRotation: boolean;
  rotationAngles: number[];
  spacing: number;
}

export interface OptimizationResult {
  placements: DesignPlacement[];
  efficiency: EfficiencyMetrics;
  iterations: number;
  duration: number; // milliseconds
}

export type ViolationType = "boundary" | "overlap" | "spacing";

export interface DesignViolation {
  type: ViolationType;
  designId: string;
  conflictDesignId?: string; // For overlap and spacing violations
  message: string;
  severity: "error" | "warning";
}

export interface WarningsSummary {
  boundaryViolations: number;
  overlapViolations: number;
  spacingViolations: number;
  totalViolations: number;
  violations: DesignViolation[];
}

export interface AlgorithmResult {
  algorithm: "bottom-left" | "best-fit" | "first-fit";
  algorithmName: string;
  placements: DesignPlacement[];
  efficiency: EfficiencyMetrics;
  executionTime: number; // milliseconds
  warnings: WarningsSummary;
}

export interface AlgorithmComparison {
  results: AlgorithmResult[];
  bestByUtilization: AlgorithmResult;
  bestByEfficiency: AlgorithmResult;
  fastest: AlgorithmResult;
}

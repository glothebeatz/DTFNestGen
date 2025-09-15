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

export interface QuantitySettings {
  distributionStrategy: "sequential" | "clustered" | "distributed" | "mixed";
  maxCopiesPerCluster: number; // For clustered strategy
  minSpacingBetweenCopies: number; // Additional spacing between copies of same design
  prioritizeDesignsByQuantity: boolean; // Place high-quantity designs first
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
  quantitySettings: QuantitySettings;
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

export interface QuantityAnalysis {
  designsWithMultipleCopies: number;
  averageCopiesPerDesign: number;
  totalUniqueDesigns: number;
  totalCopies: number;
  quantityDistribution: { [quantity: number]: number }; // e.g., {1: 5, 2: 3, 5: 1} = 5 designs with 1 copy, 3 designs with 2 copies, etc.
  topQuantityDesigns: Array<{ designId: string; copies: number; designName?: string }>;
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
  
  // Enhanced quantity analysis
  quantityAnalysis: QuantityAnalysis;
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

export type ViolationType = "boundary" | "overlap" | "spacing" | "quantity";

export interface DesignViolation {
  type: ViolationType;
  designId: string;
  conflictDesignId?: string; // For overlap and spacing violations
  message: string;
  severity: "error" | "warning";
  copyIndex?: number; // For quantity-specific violations
  quantityIssue?: "insufficient_space" | "max_copies_exceeded" | "clustering_failed";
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
  bestByQuantityEfficiency: AlgorithmResult; // Best at handling high-quantity designs
}

// New interfaces for advanced quantity management
export interface DesignQuantityInfo {
  designId: string;
  requestedCopies: number;
  placedCopies: number;
  failedCopies: number;
  averageSpacingBetweenCopies?: number;
}

export interface QuantityOptimizationResult {
  strategy: string;
  totalPlaced: number;
  totalRequested: number;
  placementEfficiency: number; // Percentage of requested copies successfully placed
  designQuantities: DesignQuantityInfo[];
  recommendations?: string[];
}

export interface BatchQuantityOperation {
  operation: "set" | "increase" | "decrease" | "multiply";
  value: number;
  designIds: string[];
  constraints?: {
    minQuantity?: number;
    maxQuantity?: number;
  };
}

// DTF-Specific Optimization Interfaces

export type FeedDirection = "horizontal" | "vertical"; // Roll feed direction for DTF
export type RotationPolicy = "unrestricted" | "grain-aligned" | "minimal" | "none"; // DTF grain/feed constraints
export type RollMode = "sheet" | "roll"; // Sheet mode (fixed W×H) vs roll mode (fixed W, variable H)

export interface DTFOptimizationWeights {
  wasteCost: number; // Weight for minimizing material waste cost (0-1)
  boundingWaste: number; // Weight for minimizing bounding box waste (0-1)
  grain: number; // Weight for grain direction compliance (0-1)
  adjacency: number; // Weight for encouraging adjacent placement (0-1)
  distance: number; // Weight for minimizing distance from center (0-1)
  cutComplexity: number; // Weight for minimizing cut path complexity (0-1)
}

export interface DTFOptimizationOptions {
  // Material optimization
  filmCostPerM2: number; // Cost per square meter of DTF film
  filmUnit?: "m2" | "ft2"; // Unit for film pricing (default: m2)
  
  // Production constraints
  feedDirection: FeedDirection; // Direction of DTF roll feed
  allowedRotationPolicy: RotationPolicy; // Rotation constraints for DTF grain
  rollMode: RollMode; // Sheet vs roll production mode
  rollWidth?: number; // Roll width in mm (for roll mode, fallback to canvas width)
  maxLinearMeters?: number; // Maximum roll length in meters (for roll mode)
  
  // Optimization weights (all default to 0.5 if not specified)
  weights: Partial<DTFOptimizationWeights>;
  
  // Batching preferences
  batchBy?: {
    sizeBucket?: boolean; // Group similar-sized designs together
    inkProfile?: boolean; // Group designs with similar ink coverage
  };
}

export interface DTFEfficiencyMetrics extends EfficiencyMetrics {
  // DTF-specific metrics
  linearMetersUsed?: number; // For roll mode - linear meters of roll used
  cutComplexityScore: number; // 0-100 score for cut path simplicity (100 = simplest)
  adjacencyScore: number; // 0-100 score for design adjacency (100 = most adjacent)
  grainAlignmentScore: number; // 0-100 score for grain direction compliance
  
  // Production metrics
  estimatedCutTime: number; // Minutes estimated for cutting operation
  productionBatchScore: number; // 0-100 score for production efficiency
}

export interface DTFNestingResult {
  placements: DesignPlacement[];
  efficiency: DTFEfficiencyMetrics; // Enhanced with DTF-specific metrics
  dtfOptimizationScore: number; // Overall DTF optimization score (0-100)
  
  // Roll mode specific
  rollMetrics?: {
    rollWidth: number; // mm
    usedHeight: number; // mm
    linearMetersUsed: number; // meters
    materialUtilization: number; // percentage
  };
}

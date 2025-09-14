export interface CanvasSettings {
  width: number;
  height: number;
  unit: "mm" | "in";
  materialCostPerCm2: number;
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

export interface EfficiencyMetrics {
  utilization: number; // Percentage
  usedArea: number; // mm²
  wasteArea: number; // mm²
  designCount: number;
  totalCopies: number;
  materialCost: number; // USD
  wasteCost: number; // USD
  totalCost: number; // USD
  savings: number; // USD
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

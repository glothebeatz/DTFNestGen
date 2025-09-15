import type { Design } from "@shared/schema";
import type { CanvasSettings, EfficiencyMetrics, DTFEfficiencyMetrics, DesignPlacement, DesignViolation, WarningsSummary, DTFOptimizationOptions, FeedDirection } from "@/types/dtf";

/**
 * Convert millimeters to pixels based on zoom level
 */
export function mmToPixels(mm: number, zoom: number): number {
  // Base conversion: 1mm = 3.779527559 pixels (96 DPI)
  const basePixelsPerMm = 3.779527559;
  return mm * basePixelsPerMm * (zoom / 100);
}

/**
 * Convert pixels to millimeters based on zoom level
 */
export function pixelsToMm(pixels: number, zoom: number): number {
  const basePixelsPerMm = 3.779527559;
  return pixels / (basePixelsPerMm * (zoom / 100));
}

/**
 * Convert millimeters to inches
 */
export function mmToInches(mm: number): number {
  return mm / 25.4;
}

/**
 * Convert inches to millimeters
 */
export function inchesToMm(inches: number): number {
  return inches * 25.4;
}

/**
 * Calculate the area of a design in square millimeters
 */
export function calculateDesignArea(design: Design): number {
  return design.width * design.height * design.copies;
}

/**
 * Calculate total area of all designs
 */
export function calculateTotalDesignArea(designs: Design[]): number {
  return designs.reduce((total, design) => total + calculateDesignArea(design), 0);
}

/**
 * Calculate canvas area in square millimeters
 */
export function calculateCanvasArea(settings: CanvasSettings): number {
  const widthMm = settings.unit === "in" ? inchesToMm(settings.width) : settings.width;
  const heightMm = settings.unit === "in" ? inchesToMm(settings.height) : settings.height;
  return widthMm * heightMm;
}

/**
 * Estimate ink coverage for CMYK + White based on design type and area
 * This is a simplified estimation - in a real system, this would analyze actual image data
 */
function estimateInkCoverage(designArea: number) {
  // Typical DTF print coverage percentages (these would be analyzed from actual designs in production)
  return {
    cyan: 0.25,    // 25% coverage
    magenta: 0.25, // 25% coverage  
    yellow: 0.25,  // 25% coverage
    black: 0.15,   // 15% coverage
    white: 0.85,   // 85% coverage (white base layer)
  };
}

/**
 * Calculate grain direction compliance score based on DTF feed direction policy
 */
function calculateGrainAlignmentScore(
  designs: (Design | DesignPlacement)[],
  dtfOptions?: DTFOptimizationOptions
): number {
  if (!dtfOptions || dtfOptions.allowedRotationPolicy === "unrestricted") {
    return 100; // No grain restrictions = perfect compliance
  }
  
  if (dtfOptions.allowedRotationPolicy === "none") {
    // All designs must be at 0° rotation
    const compliantDesigns = designs.filter(design => (design.rotation || 0) === 0).length;
    return designs.length > 0 ? (compliantDesigns / designs.length) * 100 : 100;
  }
  
  if (dtfOptions.allowedRotationPolicy === "grain-aligned") {
    // Designs should align with feed direction
    const feedDirection = dtfOptions.feedDirection || "horizontal";
    const compliantDesigns = designs.filter(design => {
      const rotation = design.rotation || 0;
      if (feedDirection === "horizontal") {
        // Horizontal feed: 0° or 180° are grain-aligned
        return rotation === 0 || rotation === 180;
      } else {
        // Vertical feed: 90° or 270° are grain-aligned
        return rotation === 90 || rotation === 270;
      }
    }).length;
    return designs.length > 0 ? (compliantDesigns / designs.length) * 100 : 100;
  }
  
  if (dtfOptions.allowedRotationPolicy === "minimal") {
    // Prefer fewer rotations - score based on how many designs are at 0°
    const unrotatedDesigns = designs.filter(design => (design.rotation || 0) === 0).length;
    return designs.length > 0 ? (unrotatedDesigns / designs.length) * 100 : 100;
  }
  
  return 100;
}

/**
 * Calculate adjacency optimization score based on how much designs share edges
 */
function calculateAdjacencyScore(designs: (Design | DesignPlacement)[]): number {
  if (designs.length <= 1) return 100;
  
  let totalEdgeSharing = 0;
  let maxPossibleSharing = 0;
  
  for (let i = 0; i < designs.length; i++) {
    for (let j = i + 1; j < designs.length; j++) {
      const design1 = designs[i];
      const design2 = designs[j];
      
      const rect1 = getEffectiveRect(design1);
      const rect2 = getEffectiveRect(design2);
      
      // Calculate shared edge length
      const sharedEdgeLength = calculateSharedEdgeLength(rect1, rect2);
      totalEdgeSharing += sharedEdgeLength;
      
      // Maximum possible sharing would be the minimum of the two perimeters
      const perimeter1 = 2 * (rect1.width + rect1.height);
      const perimeter2 = 2 * (rect2.width + rect2.height);
      maxPossibleSharing += Math.min(perimeter1, perimeter2) / 4; // Rough estimate
    }
  }
  
  return maxPossibleSharing > 0 ? Math.min(100, (totalEdgeSharing / maxPossibleSharing) * 100) : 0;
}

/**
 * Calculate shared edge length between two rectangles
 */
function calculateSharedEdgeLength(
  rect1: { x: number; y: number; width: number; height: number },
  rect2: { x: number; y: number; width: number; height: number }
): number {
  let sharedLength = 0;
  const tolerance = 0.1; // 0.1mm tolerance for edge alignment
  
  // Check if rectangles are adjacent (touching but not overlapping)
  const rect1Right = rect1.x + rect1.width;
  const rect1Bottom = rect1.y + rect1.height;
  const rect2Right = rect2.x + rect2.width;
  const rect2Bottom = rect2.y + rect2.height;
  
  // Right edge of rect1 touches left edge of rect2
  if (Math.abs(rect1Right - rect2.x) <= tolerance) {
    const overlapStart = Math.max(rect1.y, rect2.y);
    const overlapEnd = Math.min(rect1Bottom, rect2Bottom);
    if (overlapEnd > overlapStart) {
      sharedLength += overlapEnd - overlapStart;
    }
  }
  
  // Left edge of rect1 touches right edge of rect2
  if (Math.abs(rect1.x - rect2Right) <= tolerance) {
    const overlapStart = Math.max(rect1.y, rect2.y);
    const overlapEnd = Math.min(rect1Bottom, rect2Bottom);
    if (overlapEnd > overlapStart) {
      sharedLength += overlapEnd - overlapStart;
    }
  }
  
  // Bottom edge of rect1 touches top edge of rect2
  if (Math.abs(rect1Bottom - rect2.y) <= tolerance) {
    const overlapStart = Math.max(rect1.x, rect2.x);
    const overlapEnd = Math.min(rect1Right, rect2Right);
    if (overlapEnd > overlapStart) {
      sharedLength += overlapEnd - overlapStart;
    }
  }
  
  // Top edge of rect1 touches bottom edge of rect2
  if (Math.abs(rect1.y - rect2Bottom) <= tolerance) {
    const overlapStart = Math.max(rect1.x, rect2.x);
    const overlapEnd = Math.min(rect1Right, rect2Right);
    if (overlapEnd > overlapStart) {
      sharedLength += overlapEnd - overlapStart;
    }
  }
  
  return sharedLength;
}

/**
 * Calculate cut complexity score based on the number of direction changes in the cut path
 */
function calculateCutComplexityScore(designs: (Design | DesignPlacement)[]): number {
  if (designs.length === 0) return 100;
  
  // Sort designs by Y coordinate, then X (simple top-to-bottom, left-to-right cutting order)
  const sortedDesigns = [...designs].sort((a, b) => {
    if (Math.abs(a.y - b.y) < 5) { // If roughly same Y level (within 5mm)
      return a.x - b.x; // Sort by X
    }
    return a.y - b.y; // Sort by Y
  });
  
  let directionChanges = 0;
  let totalDistance = 0;
  let previousDesign: (Design | DesignPlacement) | null = null;
  
  sortedDesigns.forEach(design => {
    if (previousDesign) {
      const deltaX = design.x - (previousDesign.x + previousDesign.width);
      const deltaY = design.y - (previousDesign.y + previousDesign.height);
      
      const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
      totalDistance += distance;
      
      // Count direction changes (simplified)
      if (Math.abs(deltaX) > 5 && Math.abs(deltaY) > 5) {
        directionChanges += 1; // Diagonal move = direction change
      }
    }
    previousDesign = design;
  });
  
  // Simpler scoring: fewer direction changes and shorter distances = higher score
  const baseScore = Math.max(0, 100 - (directionChanges * 10));
  const distancePenalty = Math.min(20, totalDistance / 100); // Penalty for long travel distances
  
  return Math.max(0, baseScore - distancePenalty);
}

/**
 * Calculate estimated cutting time based on perimeter and complexity
 */
function calculateEstimatedCutTime(designs: (Design | DesignPlacement)[]): number {
  let totalPerimeter = 0;
  let complexityFactor = 1;
  
  designs.forEach(design => {
    const perimeter = 2 * (design.width + design.height);
    totalPerimeter += perimeter;
    
    // Add complexity for rotated designs
    if (design.rotation && design.rotation !== 0) {
      complexityFactor += 0.1; // 10% time increase per rotated design
    }
  });
  
  // Estimate: 1mm of perimeter = 0.01 minutes cutting time (60mm/min cutting speed)
  const baseCutTime = totalPerimeter * 0.01; // minutes
  const estimatedTime = baseCutTime * complexityFactor;
  
  return estimatedTime;
}

/**
 * Calculate production batch score based on size similarity and ink profile grouping
 */
function calculateProductionBatchScore(designs: (Design | DesignPlacement)[]): number {
  if (designs.length <= 1) return 100;
  
  // Calculate size variation score (designs with similar sizes are easier to batch)
  const areas = designs.map(design => design.width * design.height);
  const avgArea = areas.reduce((sum, area) => sum + area, 0) / areas.length;
  const sizeVariation = areas.reduce((sum, area) => sum + Math.abs(area - avgArea), 0) / areas.length;
  const sizeScore = Math.max(0, 100 - (sizeVariation / avgArea) * 100);
  
  // Simplified ink profile score (in real implementation, this would analyze actual design colors)
  const inkProfileScore = 85; // Assume good ink profile batching
  
  // Combine scores
  return (sizeScore * 0.6) + (inkProfileScore * 0.4);
}

/**
 * Calculate comprehensive material efficiency metrics with detailed cost breakdown
 * Enhanced with DTF-specific optimizations and metrics
 */
export function calculateEfficiency(
  designs: Design[], 
  settings: CanvasSettings,
  dtfOptions?: DTFOptimizationOptions,
  placedInstances?: DesignPlacement[]
): DTFEfficiencyMetrics {
  // Use placed instances for calculation if available, otherwise use designs
  const itemsToAnalyze = placedInstances && placedInstances.length > 0 ? placedInstances : designs;
  
  // Calculate dimensions based on DTF options
  let canvasArea: number;
  let effectiveWidth: number;
  let effectiveHeight: number;
  let linearMetersUsed: number | undefined = undefined;
  
  if (dtfOptions?.rollMode === "roll") {
    // Roll mode: use rollWidth, calculate linear meters used
    effectiveWidth = dtfOptions.rollWidth || settings.width;
    
    // Find the maximum Y coordinate + height to determine roll length used
    let maxY = 0;
    itemsToAnalyze.forEach(item => {
      const itemRect = getEffectiveRect(item);
      maxY = Math.max(maxY, itemRect.y + itemRect.height);
    });
    
    effectiveHeight = maxY; // Height = linear length used
    linearMetersUsed = effectiveHeight / 1000; // Convert mm to meters
    canvasArea = effectiveWidth * effectiveHeight;
  } else {
    // Sheet mode: use canvas dimensions
    effectiveWidth = settings.unit === "in" ? inchesToMm(settings.width) : settings.width;
    effectiveHeight = settings.unit === "in" ? inchesToMm(settings.height) : settings.height;
    canvasArea = effectiveWidth * effectiveHeight;
  }
  
  const totalDesignArea = calculateTotalDesignArea(designs);
  const utilization = canvasArea > 0 ? (totalDesignArea / canvasArea) * 100 : 0;
  const wasteArea = Math.max(0, canvasArea - totalDesignArea);
  
  // Convert areas to different units
  const canvasAreaCm2 = canvasArea / 100; // mm² to cm²
  const canvasAreaM2 = canvasAreaCm2 / 10000; // cm² to m²
  const usedAreaCm2 = totalDesignArea / 100;
  const usedAreaM2 = usedAreaCm2 / 10000;
  const wasteAreaCm2 = wasteArea / 100;
  const wasteAreaM2 = wasteAreaCm2 / 10000;
  
  const costs = settings.materialCosts;
  
  // Film cost calculation
  const filmCostPerM2 = costs.filmUnit === "ft2" ? costs.filmCostPerM2 * 10.764 : costs.filmCostPerM2; // Convert ft² to m²
  const filmCost = canvasAreaM2 * filmCostPerM2;
  const wasteFilmCost = wasteAreaM2 * filmCostPerM2;
  
  // Powder cost calculation (typically ~30g per m²)
  const powderUsageKgPerM2 = 0.03; // 30g per m²
  const powderUsage = canvasAreaM2 * powderUsageKgPerM2;
  const powderCost = powderUsage * costs.powderCostPerKg;
  const wastePowderCost = wasteAreaM2 * powderUsageKgPerM2 * costs.powderCostPerKg;
  
  // Ink coverage estimation
  const inkCoverage = estimateInkCoverage(usedAreaCm2);
  
  // Ink cost calculation (based on coverage and configurable ink consumption)
  const inkConsumptionMlPerCm2 = costs.inkMlPerCm2At100 || 0.0015; // Default to realistic 0.0015ml per cm² at 100% coverage
  const cyanInkCost = usedAreaCm2 * inkCoverage.cyan * inkConsumptionMlPerCm2 * costs.cyanInkCost;
  const magentaInkCost = usedAreaCm2 * inkCoverage.magenta * inkConsumptionMlPerCm2 * costs.magentaInkCost;
  const yellowInkCost = usedAreaCm2 * inkCoverage.yellow * inkConsumptionMlPerCm2 * costs.yellowInkCost;
  const blackInkCost = usedAreaCm2 * inkCoverage.black * inkConsumptionMlPerCm2 * costs.blackInkCost;
  const whiteInkCost = usedAreaCm2 * inkCoverage.white * inkConsumptionMlPerCm2 * costs.whiteInkCost;
  const totalInkCost = cyanInkCost + magentaInkCost + yellowInkCost + blackInkCost + whiteInkCost;
  
  // Labor cost calculation
  const setupCost = costs.setupCostPerJob;
  const processingTimeHours = (canvasAreaM2 * costs.estimatedProcessingTimePerM2) / 60; // Convert minutes to hours
  const processingCost = processingTimeHours * costs.processingCostPerHour;
  
  // Cost breakdown
  const costBreakdown = {
    // Material costs
    filmCost,
    
    // Ink costs
    cyanInkCost,
    magentaInkCost,
    yellowInkCost,
    blackInkCost,
    whiteInkCost,
    totalInkCost,
    
    // Other costs
    powderCost,
    setupCost,
    processingCost,
    
    // Totals
    materialCost: filmCost + powderCost,
    productionCost: totalInkCost + setupCost + processingCost,
    totalCost: filmCost + powderCost + totalInkCost + setupCost + processingCost,
    
    // Waste costs
    wasteFilmCost,
    wastePowderCost,
    totalWasteCost: wasteFilmCost + wastePowderCost,
  };
  
  // Calculate savings compared to manual layout (assume 20% less efficient)
  const manualEfficiency = utilization * 0.8;
  const manualCanvasArea = manualEfficiency > 0 ? totalDesignArea / (manualEfficiency / 100) : canvasArea;
  const manualCanvasAreaM2 = manualCanvasArea / 1000000; // mm² to m²
  
  // Manual layout would use more material
  const manualFilmCost = manualCanvasAreaM2 * filmCostPerM2;
  const manualPowderCost = manualCanvasAreaM2 * powderUsageKgPerM2 * costs.powderCostPerKg;
  const manualMaterialCost = manualFilmCost + manualPowderCost;
  
  const savings = Math.max(0, manualMaterialCost - (filmCost + powderCost));

  // Calculate quantity analysis
  const totalCopies = designs.reduce((sum, design) => sum + design.copies, 0);
  const designsWithMultipleCopies = designs.filter(design => design.copies > 1).length;
  const averageCopiesPerDesign = designs.length > 0 ? totalCopies / designs.length : 0;
  
  // Create quantity distribution map
  const quantityDistribution: { [quantity: number]: number } = {};
  designs.forEach(design => {
    quantityDistribution[design.copies] = (quantityDistribution[design.copies] || 0) + 1;
  });
  
  // Get top quantity designs (sorted by copies, top 5)
  const topQuantityDesigns = designs
    .map(design => ({ designId: design.id, copies: design.copies, designName: design.name }))
    .sort((a, b) => b.copies - a.copies)
    .slice(0, 5);

  const quantityAnalysis = {
    designsWithMultipleCopies,
    averageCopiesPerDesign,
    totalUniqueDesigns: designs.length,
    totalCopies,
    quantityDistribution,
    topQuantityDesigns,
  };

  // Calculate DTF-specific metrics
  const grainAlignmentScore = calculateGrainAlignmentScore(itemsToAnalyze, dtfOptions);
  const adjacencyScore = calculateAdjacencyScore(itemsToAnalyze);
  const cutComplexityScore = calculateCutComplexityScore(itemsToAnalyze);
  const estimatedCutTime = calculateEstimatedCutTime(itemsToAnalyze);
  const productionBatchScore = calculateProductionBatchScore(itemsToAnalyze);

  return {
    utilization,
    usedArea: totalDesignArea,
    wasteArea,
    designCount: designs.length,
    totalCopies,
    
    // Legacy fields (mapped to new structure)
    materialCost: costBreakdown.materialCost, // Film + powder only (corrected mapping)
    wasteCost: costBreakdown.totalWasteCost,
    totalCost: costBreakdown.totalCost,
    savings,
    
    // New detailed breakdown
    costBreakdown,
    inkCoverage,
    quantityAnalysis,
    
    // DTF-specific metrics
    linearMetersUsed, // undefined for sheet mode, meters for roll mode
    cutComplexityScore,
    adjacencyScore,
    grainAlignmentScore,
    estimatedCutTime,
    productionBatchScore,
  };
}

/**
 * Check if two rectangles overlap
 */
export function rectanglesOverlap(
  rect1: { x: number, y: number, width: number, height: number },
  rect2: { x: number, y: number, width: number, height: number }
): boolean {
  return rect1.x < rect2.x + rect2.width &&
         rect1.x + rect1.width > rect2.x &&
         rect1.y < rect2.y + rect2.height &&
         rect1.y + rect1.height > rect2.y;
}

/**
 * Check if a rectangle is within canvas bounds
 * In roll mode, only enforces width constraint (unlimited height)
 */
export function isWithinCanvas(
  rect: { x: number, y: number, width: number, height: number },
  canvasWidth: number,
  canvasHeight: number,
  dtfOptions?: DTFOptimizationOptions
): boolean {
  // Basic position checks (always required)
  if (rect.x < 0 || rect.y < 0) {
    return false;
  }
  
  // In roll mode, use rollWidth and skip height constraint
  if (dtfOptions?.rollMode === "roll") {
    const rollWidth = dtfOptions.rollWidth || canvasWidth;
    
    // Check width constraint using rollWidth
    if (rect.x + rect.width > rollWidth) {
      return false;
    }
    
    // Check optional maxLinearMeters constraint
    if (dtfOptions.maxLinearMeters) {
      const maxHeightMm = dtfOptions.maxLinearMeters * 1000; // Convert meters to mm
      if (rect.y + rect.height > maxHeightMm) {
        return false;
      }
    }
    
    // In roll mode, y can extend unlimited (or up to maxLinearMeters)
    return true;
  } else {
    // Sheet mode: enforce both width and height constraints
    return rect.x + rect.width <= canvasWidth && 
           rect.y + rect.height <= canvasHeight;
  }
}

/**
 * Get rotated dimensions for a design
 */
export function getRotatedDimensions(
  width: number, 
  height: number, 
  rotation: number
): { width: number, height: number } {
  if (rotation === 90 || rotation === 270) {
    return { width: height, height: width };
  }
  return { width, height };
}

/**
 * Find the best position to place a design without overlapping
 * In roll mode, allows unlimited Y expansion up to reasonable limits
 */
export function findBestPosition(
  design: Design,
  existingDesigns: Design[],
  canvasWidth: number,
  canvasHeight: number,
  spacing: number = 2,
  dtfOptions?: DTFOptimizationOptions
): { x: number, y: number } | null {
  
  const step = 1; // Check positions every 1mm
  
  // Determine search limits based on mode
  let maxY: number;
  let maxX: number;
  
  if (dtfOptions?.rollMode === "roll") {
    // Roll mode: use rollWidth for X constraint, unlimited Y (or maxLinearMeters)
    maxX = (dtfOptions.rollWidth || canvasWidth) - design.width;
    
    if (dtfOptions.maxLinearMeters) {
      maxY = (dtfOptions.maxLinearMeters * 1000) - design.height; // Convert meters to mm
    } else {
      maxY = 10000 - design.height; // Default reasonable limit: 10 meters
    }
  } else {
    // Sheet mode: use canvas dimensions
    maxX = canvasWidth - design.width;
    maxY = canvasHeight - design.height;
  }
  
  // Ensure we don't search beyond reasonable bounds
  maxX = Math.max(0, maxX);
  maxY = Math.max(0, maxY);
  
  for (let y = 0; y <= maxY; y += step) {
    for (let x = 0; x <= maxX; x += step) {
      const rect = {
        x,
        y,
        width: design.width + spacing,
        height: design.height + spacing
      };
      
      const hasOverlap = existingDesigns.some(existingDesign => {
        const existingRect = {
          x: existingDesign.x,
          y: existingDesign.y,
          width: existingDesign.width + spacing,
          height: existingDesign.height + spacing
        };
        return rectanglesOverlap(rect, existingRect);
      });
      
      if (!hasOverlap) {
        return { x, y };
      }
    }
  }
  
  return null;
}

/**
 * Get effective rectangle for a design or placement considering rotation
 */
export function getEffectiveRect(
  item: Design | DesignPlacement,
  padding: number = 0
): { x: number, y: number, width: number, height: number } {
  const rotation = item.rotation || 0;
  const { width, height } = getRotatedDimensions(item.width, item.height, rotation);
  
  // Calculate center point for rotation
  const centerX = item.x + item.width / 2;
  const centerY = item.y + item.height / 2;
  
  // Adjust position for rotated dimensions
  let x = item.x;
  let y = item.y;
  
  if (rotation === 90 || rotation === 270) {
    x = centerX - width / 2;
    y = centerY - height / 2;
  }
  
  return {
    x: x - padding,
    y: y - padding,
    width: width + (padding * 2),
    height: height + (padding * 2)
  };
}

/**
 * Check if two designs/placements overlap
 */
export function designsOverlap(
  item1: Design | DesignPlacement,
  item2: Design | DesignPlacement
): boolean {
  const rect1 = getEffectiveRect(item1);
  const rect2 = getEffectiveRect(item2);
  return rectanglesOverlap(rect1, rect2);
}

/**
 * Check if two designs/placements violate spacing requirements
 */
export function violatesSpacing(
  item1: Design | DesignPlacement,
  item2: Design | DesignPlacement,
  requiredSpacing: number
): boolean {
  if (designsOverlap(item1, item2)) {
    return true; // Overlap is a spacing violation
  }
  
  const rect1 = getEffectiveRect(item1, requiredSpacing / 2);
  const rect2 = getEffectiveRect(item2, requiredSpacing / 2);
  return rectanglesOverlap(rect1, rect2);
}

/**
 * Check if a design/placement violates canvas boundaries
 * In roll mode, allows unlimited height expansion
 */
export function violatesBoundary(
  item: Design | DesignPlacement,
  canvasWidth: number,
  canvasHeight: number,
  dtfOptions?: DTFOptimizationOptions
): boolean {
  const rect = getEffectiveRect(item);
  return !isWithinCanvas(rect, canvasWidth, canvasHeight, dtfOptions);
}

/**
 * Detect all violations for designs
 */
export function detectDesignViolations(
  designs: Design[],
  canvasWidth: number,
  canvasHeight: number,
  spacing: number = 2
): DesignViolation[] {
  const violations: DesignViolation[] = [];
  
  // Check each design for violations
  designs.forEach((design, index) => {
    // Check boundary violations
    if (violatesBoundary(design, canvasWidth, canvasHeight)) {
      violations.push({
        type: "boundary",
        designId: design.id,
        message: `${design.name} extends beyond canvas boundaries`,
        severity: "error"
      });
    }
    
    // Check against other designs for overlaps and spacing
    designs.slice(index + 1).forEach(otherDesign => {
      if (designsOverlap(design, otherDesign)) {
        violations.push({
          type: "overlap",
          designId: design.id,
          conflictDesignId: otherDesign.id,
          message: `${design.name} overlaps with ${otherDesign.name}`,
          severity: "error"
        });
      } else if (violatesSpacing(design, otherDesign, spacing)) {
        violations.push({
          type: "spacing",
          designId: design.id,
          conflictDesignId: otherDesign.id,
          message: `${design.name} is too close to ${otherDesign.name} (less than ${spacing}mm spacing)`,
          severity: "warning"
        });
      }
    });
  });
  
  return violations;
}

/**
 * Detect all violations for placed instances
 */
export function detectPlacementViolations(
  placements: DesignPlacement[],
  designs: Design[],
  canvasWidth: number,
  canvasHeight: number,
  spacing: number = 2
): DesignViolation[] {
  const violations: DesignViolation[] = [];
  
  // Check each placement for violations
  placements.forEach((placement, index) => {
    const design = designs.find(d => d.id === placement.designId);
    if (!design) return;
    
    // Check boundary violations
    if (violatesBoundary(placement, canvasWidth, canvasHeight)) {
      violations.push({
        type: "boundary",
        designId: placement.designId,
        message: `${design.name} extends beyond canvas boundaries`,
        severity: "error"
      });
    }
    
    // Check against other placements for overlaps and spacing
    placements.slice(index + 1).forEach(otherPlacement => {
      const otherDesign = designs.find(d => d.id === otherPlacement.designId);
      if (!otherDesign) return;
      
      if (designsOverlap(placement, otherPlacement)) {
        violations.push({
          type: "overlap",
          designId: placement.designId,
          conflictDesignId: otherPlacement.designId,
          message: `${design.name} overlaps with ${otherDesign.name}`,
          severity: "error"
        });
      } else if (violatesSpacing(placement, otherPlacement, spacing)) {
        violations.push({
          type: "spacing",
          designId: placement.designId,
          conflictDesignId: otherPlacement.designId,
          message: `${design.name} is too close to ${otherDesign.name} (less than ${spacing}mm spacing)`,
          severity: "warning"
        });
      }
    });
  });
  
  return violations;
}

/**
 * Generate warnings summary from violations
 */
export function generateWarningsSummary(violations: DesignViolation[]): WarningsSummary {
  const boundaryViolations = violations.filter(v => v.type === "boundary").length;
  const overlapViolations = violations.filter(v => v.type === "overlap").length;
  const spacingViolations = violations.filter(v => v.type === "spacing").length;
  
  return {
    boundaryViolations,
    overlapViolations,
    spacingViolations,
    totalViolations: violations.length,
    violations
  };
}

import type { Design } from "@shared/schema";
import type { CanvasSettings, EfficiencyMetrics, DesignPlacement, DesignViolation, WarningsSummary } from "@/types/dtf";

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
 * Calculate material efficiency metrics
 */
export function calculateEfficiency(designs: Design[], settings: CanvasSettings): EfficiencyMetrics {
  const canvasArea = calculateCanvasArea(settings);
  const totalDesignArea = calculateTotalDesignArea(designs);
  const utilization = canvasArea > 0 ? (totalDesignArea / canvasArea) * 100 : 0;
  const wasteArea = Math.max(0, canvasArea - totalDesignArea);
  
  // Convert areas to cm² for cost calculation
  const canvasAreaCm2 = canvasArea / 100; // mm² to cm²
  const wasteAreaCm2 = wasteArea / 100;
  const usedAreaCm2 = totalDesignArea / 100;
  
  const materialCost = canvasAreaCm2 * settings.materialCostPerCm2;
  const wasteCost = wasteAreaCm2 * settings.materialCostPerCm2;
  const totalCost = materialCost;
  
  // Calculate savings compared to manual layout (assume 20% less efficient)
  const manualEfficiency = utilization * 0.8;
  const manualCanvasArea = totalDesignArea / (manualEfficiency / 100);
  const manualCost = (manualCanvasArea / 100) * settings.materialCostPerCm2;
  const savings = Math.max(0, manualCost - totalCost);

  return {
    utilization,
    usedArea: totalDesignArea,
    wasteArea,
    designCount: designs.length,
    totalCopies: designs.reduce((sum, design) => sum + design.copies, 0),
    materialCost,
    wasteCost,
    totalCost,
    savings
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
 */
export function isWithinCanvas(
  rect: { x: number, y: number, width: number, height: number },
  canvasWidth: number,
  canvasHeight: number
): boolean {
  return rect.x >= 0 && 
         rect.y >= 0 && 
         rect.x + rect.width <= canvasWidth && 
         rect.y + rect.height <= canvasHeight;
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
 */
export function findBestPosition(
  design: Design,
  existingDesigns: Design[],
  canvasWidth: number,
  canvasHeight: number,
  spacing: number = 2
): { x: number, y: number } | null {
  
  const step = 1; // Check positions every 1mm
  
  for (let y = 0; y <= canvasHeight - design.height; y += step) {
    for (let x = 0; x <= canvasWidth - design.width; x += step) {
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
 */
export function violatesBoundary(
  item: Design | DesignPlacement,
  canvasWidth: number,
  canvasHeight: number
): boolean {
  const rect = getEffectiveRect(item);
  return !isWithinCanvas(rect, canvasWidth, canvasHeight);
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

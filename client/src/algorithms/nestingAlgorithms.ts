import type { Design } from "@shared/schema";
import type { DesignPlacement } from "@/types/dtf";

export interface NestingResult {
  placements: DesignPlacement[];
  efficiency: number;
  totalArea: number;
  usedArea: number;
  wasteArea: number;
}

/**
 * Bottom-Left Fill algorithm implementation
 * Places designs starting from bottom-left, finding the lowest-leftmost position for each design
 */
export function bottomLeftFill(
  designs: Design[], 
  canvasWidth: number, 
  canvasHeight: number, 
  spacing: number = 2,
  allowedRotations: number[] = [0, 90]
): DesignPlacement[] {
  const placements: DesignPlacement[] = [];
  const placedRectangles: Array<{ x: number, y: number, width: number, height: number }> = [];

  // Sort designs by area (largest first) for better packing
  const sortedDesigns = [...designs].sort((a, b) => (b.width * b.height) - (a.width * a.height));

  sortedDesigns.forEach(design => {
    for (let copyIndex = 0; copyIndex < design.copies; copyIndex++) {
      const bestPosition = findBottomLeftPosition(
        design,
        placedRectangles,
        canvasWidth,
        canvasHeight,
        spacing,
        allowedRotations
      );

      if (bestPosition) {
        const placement: DesignPlacement = {
          designId: design.id,
          x: bestPosition.x,
          y: bestPosition.y,
          width: bestPosition.width,
          height: bestPosition.height,
          rotation: bestPosition.rotation
        };

        placements.push(placement);
        placedRectangles.push({
          x: bestPosition.x,
          y: bestPosition.y,
          width: bestPosition.width + spacing,
          height: bestPosition.height + spacing
        });
      }
    }
  });

  return placements;
}

/**
 * Find the bottom-left position for a design, trying all rotations
 */
function findBottomLeftPosition(
  design: Design,
  placedRectangles: Array<{ x: number, y: number, width: number, height: number }>,
  canvasWidth: number,
  canvasHeight: number,
  spacing: number,
  allowedRotations: number[] = [0, 90]
): { x: number, y: number, width: number, height: number, rotation: number } | null {
  
  const rotations = allowedRotations.map(rotation => {
    // For 0° and 180°, use original dimensions
    // For 90° and 270°, swap width and height
    const isRotated = rotation === 90 || rotation === 270;
    return {
      width: isRotated ? design.height : design.width,
      height: isRotated ? design.width : design.height,
      rotation
    };
  });

  let bestPosition: { x: number, y: number, width: number, height: number, rotation: number } | null = null;
  let bestY = canvasHeight;
  let bestX = canvasWidth;

  rotations.forEach(({ width, height, rotation }) => {
    if (width > canvasWidth || height > canvasHeight) return;

    const position = findBottomLeftPositionForSize(
      width, 
      height, 
      placedRectangles, 
      canvasWidth, 
      canvasHeight, 
      spacing
    );

    if (position && (position.y < bestY || (position.y === bestY && position.x < bestX))) {
      bestPosition = { ...position, width, height, rotation };
      bestY = position.y;
      bestX = position.x;
    }
  });

  return bestPosition;
}

/**
 * Find bottom-left position for specific width/height
 */
function findBottomLeftPositionForSize(
  width: number,
  height: number,
  placedRectangles: Array<{ x: number, y: number, width: number, height: number }>,
  canvasWidth: number,
  canvasHeight: number,
  spacing: number
): { x: number, y: number } | null {
  
  // Try all possible positions, starting from bottom-left
  for (let y = 0; y <= canvasHeight - height; y++) {
    for (let x = 0; x <= canvasWidth - width; x++) {
      const rect = { x, y, width: width + spacing, height: height + spacing };
      
      if (!hasCollision(rect, placedRectangles)) {
        return { x, y };
      }
    }
  }

  return null;
}

/**
 * Check if a rectangle collides with any placed rectangles
 */
function hasCollision(
  rect: { x: number, y: number, width: number, height: number },
  placedRectangles: Array<{ x: number, y: number, width: number, height: number }>
): boolean {
  return placedRectangles.some(placed => 
    rect.x < placed.x + placed.width &&
    rect.x + rect.width > placed.x &&
    rect.y < placed.y + placed.height &&
    rect.y + rect.height > placed.y
  );
}

/**
 * Best Fit Decreasing algorithm
 * Places designs in rectangles with the best (least wasteful) fit
 */
export function bestFitDecreasing(
  designs: Design[],
  canvasWidth: number,
  canvasHeight: number,
  spacing: number = 2,
  allowedRotations: number[] = [0, 90]
): DesignPlacement[] {
  // For now, use bottom-left fill as implementation
  // TODO: Implement proper best-fit algorithm
  return bottomLeftFill(designs, canvasWidth, canvasHeight, spacing, allowedRotations);
}

/**
 * First Fit Decreasing algorithm
 * Places designs in the first available space that fits
 */
export function firstFitDecreasing(
  designs: Design[],
  canvasWidth: number,
  canvasHeight: number,
  spacing: number = 2,
  allowedRotations: number[] = [0, 90]
): DesignPlacement[] {
  // For now, use bottom-left fill as implementation
  // TODO: Implement proper first-fit algorithm
  return bottomLeftFill(designs, canvasWidth, canvasHeight, spacing, allowedRotations);
}

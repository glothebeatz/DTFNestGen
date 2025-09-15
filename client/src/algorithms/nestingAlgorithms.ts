import type { Design } from "@shared/schema";
import type { DesignPlacement, QuantitySettings, DTFOptimizationOptions, FeedDirection, RotationPolicy } from "@/types/dtf";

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
 * In web coordinates where y=0 is top, "bottom" means higher y values (towards canvas bottom)
 */
export function bottomLeftFill(
  designs: Design[], 
  canvasWidth: number, 
  canvasHeight: number, 
  spacing: number = 2,
  allowedRotations: number[] = [0, 90],
  quantitySettings?: QuantitySettings,
  dtfOptions?: DTFOptimizationOptions
): DesignPlacement[] {
  // Check if we should use special distribution strategies
  if (quantitySettings?.distributionStrategy && quantitySettings.distributionStrategy !== "sequential") {
    switch (quantitySettings.distributionStrategy) {
      case "clustered":
        return clusterDistribution(designs, canvasWidth, canvasHeight, spacing, allowedRotations, quantitySettings, dtfOptions);
      case "distributed":
        return distributedPlacement(designs, canvasWidth, canvasHeight, spacing, allowedRotations, quantitySettings, dtfOptions);
      case "mixed":
        return mixedDistribution(designs, canvasWidth, canvasHeight, spacing, allowedRotations, quantitySettings, dtfOptions);
    }
  }

  // Default sequential placement with bottom-left positioning
  const placements: DesignPlacement[] = [];
  const placedRectangles: Array<{ x: number, y: number, width: number, height: number }> = [];

  // Sort designs by area (largest first) for better packing
  let sortedDesigns = [...designs];
  if (quantitySettings?.prioritizeDesignsByQuantity) {
    sortedDesigns = sortedDesigns.sort((a, b) => b.copies - a.copies);
  } else {
    sortedDesigns = sortedDesigns.sort((a, b) => (b.width * b.height) - (a.width * a.height));
  }

  sortedDesigns.forEach(design => {
    for (let copyIndex = 0; copyIndex < design.copies; copyIndex++) {
      const bestPosition = findBottomLeftPosition(
        design,
        placedRectangles,
        canvasWidth,
        canvasHeight,
        spacing,
        allowedRotations,
        dtfOptions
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
 * When DTF options provided, uses comprehensive placement scoring
 * Otherwise uses bottom-left heuristic (highest y value, then leftmost x value)
 */
function findBottomLeftPosition(
  design: Design,
  placedRectangles: Array<{ x: number, y: number, width: number, height: number }>,
  canvasWidth: number,
  canvasHeight: number,
  spacing: number,
  allowedRotations: number[] = [0, 90],
  dtfOptions?: DTFOptimizationOptions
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
  
  // Use DTF scoring if options provided, otherwise use bottom-left heuristic
  if (dtfOptions) {
    let bestScore = Infinity;
    
    rotations.forEach(({ width, height, rotation }) => {
      // Roll-aware dimension checking
      let maxWidth: number;
      let maxHeight: number;
      
      if (dtfOptions?.rollMode === "roll") {
        // Roll mode: use rollWidth for width constraint, unlimited height (or maxLinearMeters)
        maxWidth = dtfOptions.rollWidth || canvasWidth;
        
        if (dtfOptions.maxLinearMeters) {
          maxHeight = dtfOptions.maxLinearMeters * 1000; // Convert meters to mm
        } else {
          maxHeight = 10000; // Default reasonable limit: 10 meters
        }
      } else {
        // Sheet mode: use canvas dimensions
        maxWidth = canvasWidth;
        maxHeight = canvasHeight;
      }
      
      if (width > maxWidth || height > maxHeight) return;

      const candidatePositions = generateCandidatePositions(
        width, 
        height, 
        placedRectangles, 
        canvasWidth, 
        canvasHeight,
        dtfOptions
      );

      candidatePositions.forEach(position => {
        if (!hasCollision(
          { x: position.x, y: position.y, width: width + spacing, height: height + spacing },
          placedRectangles
        )) {
          // Use DTF placement scoring for optimal positioning
          const score = calculatePlacementScore(
            design,
            position.x,
            position.y,
            width,
            height,
            rotation,
            placedRectangles,
            canvasWidth,
            canvasHeight,
            dtfOptions
          );
          
          if (score < bestScore) {
            bestPosition = { ...position, width, height, rotation };
            bestScore = score;
          }
        }
      });
    });
  } else {
    // Fallback to original bottom-left heuristic when no DTF options
    let lowestY = -1;  // Start with invalid Y, looking for highest valid Y (bottom)
    let leftmostX = canvasWidth;

    rotations.forEach(({ width, height, rotation }) => {
      // Roll-aware dimension checking
      let maxWidth: number;
      let maxHeight: number;
      
      if (dtfOptions?.rollMode === "roll") {
        // Roll mode: use rollWidth for width constraint, unlimited height (or maxLinearMeters)
        maxWidth = dtfOptions.rollWidth || canvasWidth;
        
        if (dtfOptions.maxLinearMeters) {
          maxHeight = dtfOptions.maxLinearMeters * 1000; // Convert meters to mm
        } else {
          maxHeight = 10000; // Default reasonable limit: 10 meters
        }
      } else {
        // Sheet mode: use canvas dimensions
        maxWidth = canvasWidth;
        maxHeight = canvasHeight;
      }
      
      if (width > maxWidth || height > maxHeight) return;

      const candidatePositions = generateCandidatePositions(
        width, 
        height, 
        placedRectangles, 
        canvasWidth, 
        canvasHeight,
        dtfOptions
      );

      candidatePositions.forEach(position => {
        if (!hasCollision(
          { x: position.x, y: position.y, width: width + spacing, height: height + spacing },
          placedRectangles
        )) {
          // For bottom-left: prefer highest y (bottom), then leftmost x
          if (position.y > lowestY || (position.y === lowestY && position.x < leftmostX)) {
            bestPosition = { ...position, width, height, rotation };
            lowestY = position.y;
            leftmostX = position.x;
          }
        }
      });
    });
  }

  return bestPosition;
}

/**
 * Generate smart candidate positions based on placed rectangles' edges
 * This replaces brute force O(W×H) search with efficient edge-based positioning
 * In roll mode, allows unlimited height expansion
 */
function generateCandidatePositions(
  width: number,
  height: number,
  placedRectangles: Array<{ x: number, y: number, width: number, height: number }>,
  canvasWidth: number,
  canvasHeight: number,
  dtfOptions?: DTFOptimizationOptions
): Array<{ x: number, y: number }> {
  const candidates: Array<{ x: number, y: number }> = [];
  
  // Determine bounds based on mode
  let maxWidth: number;
  let maxHeight: number;
  
  if (dtfOptions?.rollMode === "roll") {
    // Roll mode: use rollWidth for width constraint, unlimited height (or maxLinearMeters)
    maxWidth = dtfOptions.rollWidth || canvasWidth;
    
    if (dtfOptions.maxLinearMeters) {
      maxHeight = dtfOptions.maxLinearMeters * 1000; // Convert meters to mm
    } else {
      maxHeight = 10000; // Default reasonable limit: 10 meters
    }
  } else {
    // Sheet mode: use canvas dimensions
    maxWidth = canvasWidth;
    maxHeight = canvasHeight;
  }
  
  // Always try origin as a candidate
  candidates.push({ x: 0, y: 0 });
  
  // Generate candidates from edges of placed rectangles
  placedRectangles.forEach(rect => {
    // Right edge positions (x = rect.x + rect.width)
    const rightX = rect.x + rect.width;
    if (rightX + width <= maxWidth) {
      candidates.push({ x: rightX, y: rect.y });  // Same Y as existing rect
      candidates.push({ x: rightX, y: 0 });       // Top of canvas
      
      // Bottom edge of existing rect
      const bottomY = rect.y + rect.height;
      if (bottomY + height <= maxHeight) {
        candidates.push({ x: rightX, y: bottomY });
      }
    }
    
    // Bottom edge positions (y = rect.y + rect.height) 
    const bottomY = rect.y + rect.height;
    if (bottomY + height <= maxHeight) {
      candidates.push({ x: rect.x, y: bottomY }); // Same X as existing rect
      candidates.push({ x: 0, y: bottomY });      // Left edge of canvas
    }
  });
  
  // Remove duplicates and invalid positions
  const uniqueCandidates = candidates.filter((candidate, index, array) => {
    // Check bounds
    if (candidate.x < 0 || candidate.y < 0 || 
        candidate.x + width > maxWidth || 
        candidate.y + height > maxHeight) {
      return false;
    }
    
    // Remove duplicates
    return array.findIndex(c => c.x === candidate.x && c.y === candidate.y) === index;
  });
  
  return uniqueCandidates;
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
  allowedRotations: number[] = [0, 90],
  quantitySettings?: QuantitySettings,
  dtfOptions?: DTFOptimizationOptions
): DesignPlacement[] {
  // Check if we should use special distribution strategies
  if (quantitySettings?.distributionStrategy && quantitySettings.distributionStrategy !== "sequential") {
    // For non-sequential strategies, use the appropriate distribution function
    switch (quantitySettings.distributionStrategy) {
      case "clustered":
        return clusterDistribution(designs, canvasWidth, canvasHeight, spacing, allowedRotations, quantitySettings, dtfOptions);
      case "distributed":
        return distributedPlacement(designs, canvasWidth, canvasHeight, spacing, allowedRotations, quantitySettings, dtfOptions);
      case "mixed":
        return mixedDistribution(designs, canvasWidth, canvasHeight, spacing, allowedRotations, quantitySettings, dtfOptions);
    }
  }

  // Default sequential placement with best-fit positioning
  const placements: DesignPlacement[] = [];
  const placedRectangles: Array<{ x: number, y: number, width: number, height: number }> = [];

  // Sort designs by area (largest first) for better packing
  let sortedDesigns = [...designs];
  if (quantitySettings?.prioritizeDesignsByQuantity) {
    sortedDesigns = sortedDesigns.sort((a, b) => b.copies - a.copies);
  } else {
    sortedDesigns = sortedDesigns.sort((a, b) => (b.width * b.height) - (a.width * a.height));
  }

  sortedDesigns.forEach(design => {
    for (let copyIndex = 0; copyIndex < design.copies; copyIndex++) {
      const bestPosition = findBestFitPosition(
        design,
        placedRectangles,
        canvasWidth,
        canvasHeight,
        spacing,
        allowedRotations,
        dtfOptions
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
 * Find the best fit position for a design, trying all rotations
 * When DTF options provided, uses comprehensive placement scoring for all DTF factors
 * Otherwise minimizes wasted space by calculating bounding box area increase
 */
function findBestFitPosition(
  design: Design,
  placedRectangles: Array<{ x: number, y: number, width: number, height: number }>,
  canvasWidth: number,
  canvasHeight: number,
  spacing: number,
  allowedRotations: number[] = [0, 90],
  dtfOptions?: DTFOptimizationOptions
): { x: number, y: number, width: number, height: number, rotation: number } | null {
  
  const rotations = allowedRotations.map(rotation => {
    const isRotated = rotation === 90 || rotation === 270;
    return {
      width: isRotated ? design.height : design.width,
      height: isRotated ? design.width : design.height,
      rotation
    };
  });

  let bestPosition: { x: number, y: number, width: number, height: number, rotation: number } | null = null;
  
  // Use DTF scoring if options provided, otherwise use bounding box waste
  if (dtfOptions) {
    let bestScore = Infinity;

    rotations.forEach(({ width, height, rotation }) => {
      // Roll-aware dimension checking
      let maxWidth: number;
      let maxHeight: number;
      
      if (dtfOptions?.rollMode === "roll") {
        // Roll mode: use rollWidth for width constraint, unlimited height (or maxLinearMeters)
        maxWidth = dtfOptions.rollWidth || canvasWidth;
        
        if (dtfOptions.maxLinearMeters) {
          maxHeight = dtfOptions.maxLinearMeters * 1000; // Convert meters to mm
        } else {
          maxHeight = 10000; // Default reasonable limit: 10 meters
        }
      } else {
        // Sheet mode: use canvas dimensions
        maxWidth = canvasWidth;
        maxHeight = canvasHeight;
      }
      
      if (width > maxWidth || height > maxHeight) return;

      const candidatePositions = generateCandidatePositions(
        width, 
        height, 
        placedRectangles, 
        canvasWidth, 
        canvasHeight,
        dtfOptions
      );

      candidatePositions.forEach(position => {
        const rect = { x: position.x, y: position.y, width: width + spacing, height: height + spacing };
        
        if (!hasCollision(rect, placedRectangles)) {
          // Use DTF placement scoring for comprehensive optimization
          const score = calculatePlacementScore(
            design,
            position.x,
            position.y,
            width,
            height,
            rotation,
            placedRectangles,
            canvasWidth,
            canvasHeight,
            dtfOptions
          );
          
          if (score < bestScore) {
            bestPosition = { x: position.x, y: position.y, width, height, rotation };
            bestScore = score;
          }
        }
      });
    });
  } else {
    // Fallback to original bounding box waste minimization when no DTF options
    let smallestWasteArea = Infinity;

    rotations.forEach(({ width, height, rotation }) => {
      // Roll-aware dimension checking
      let maxWidth: number;
      let maxHeight: number;
      
      if (dtfOptions?.rollMode === "roll") {
        // Roll mode: use rollWidth for width constraint, unlimited height (or maxLinearMeters)
        maxWidth = dtfOptions.rollWidth || canvasWidth;
        
        if (dtfOptions.maxLinearMeters) {
          maxHeight = dtfOptions.maxLinearMeters * 1000; // Convert meters to mm
        } else {
          maxHeight = 10000; // Default reasonable limit: 10 meters
        }
      } else {
        // Sheet mode: use canvas dimensions
        maxWidth = canvasWidth;
        maxHeight = canvasHeight;
      }
      
      if (width > maxWidth || height > maxHeight) return;

      const candidatePositions = generateCandidatePositions(
        width, 
        height, 
        placedRectangles, 
        canvasWidth, 
        canvasHeight,
        dtfOptions
      );

      candidatePositions.forEach(position => {
        const rect = { x: position.x, y: position.y, width: width + spacing, height: height + spacing };
        
        if (!hasCollision(rect, placedRectangles)) {
          // Calculate actual waste: bounding box area increase
          const wasteArea = calculateBoundingBoxWaste(
            position.x, position.y, width, height, placedRectangles, canvasWidth, canvasHeight
          );
          
          if (wasteArea < smallestWasteArea) {
            bestPosition = { x: position.x, y: position.y, width, height, rotation };
            smallestWasteArea = wasteArea;
          }
        }
      });
    });
  }

  return bestPosition;
}

/**
 * Calculate bounding box waste - the area increase of the smallest enclosing rectangle
 * This is the proper metric for Best Fit: minimize the total bounding box expansion
 */
function calculateBoundingBoxWaste(
  x: number, 
  y: number, 
  width: number, 
  height: number,
  placedRectangles: Array<{ x: number, y: number, width: number, height: number }>,
  canvasWidth: number,
  canvasHeight: number
): number {
  if (placedRectangles.length === 0) {
    // If no rectangles placed yet, area is just the rectangle size
    return width * height;
  }
  
  // Calculate current bounding box of all placed rectangles
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  
  placedRectangles.forEach(rect => {
    minX = Math.min(minX, rect.x);
    minY = Math.min(minY, rect.y);
    maxX = Math.max(maxX, rect.x + rect.width);
    maxY = Math.max(maxY, rect.y + rect.height);
  });
  
  const currentBoundingWidth = maxX - minX;
  const currentBoundingHeight = maxY - minY;
  const currentBoundingArea = currentBoundingWidth * currentBoundingHeight;
  
  // Calculate new bounding box after adding this rectangle
  const newMinX = Math.min(minX, x);
  const newMinY = Math.min(minY, y);
  const newMaxX = Math.max(maxX, x + width);
  const newMaxY = Math.max(maxY, y + height);
  
  const newBoundingWidth = newMaxX - newMinX;
  const newBoundingHeight = newMaxY - newMinY;
  const newBoundingArea = newBoundingWidth * newBoundingHeight;
  
  // Return the area increase (waste)
  const wasteArea = newBoundingArea - currentBoundingArea;
  
  // Add small penalty for positions far from existing rectangles to encourage compactness
  const centerX = (minX + maxX) / 2;
  const centerY = (minY + maxY) / 2;
  const newCenterX = x + width / 2;
  const newCenterY = y + height / 2;
  const distancePenalty = Math.sqrt(
    Math.pow(newCenterX - centerX, 2) + Math.pow(newCenterY - centerY, 2)
  ) * 0.1; // Small weight to break ties
  
  return wasteArea + distancePenalty;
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
  allowedRotations: number[] = [0, 90],
  quantitySettings?: QuantitySettings,
  dtfOptions?: DTFOptimizationOptions
): DesignPlacement[] {
  // Check if we should use special distribution strategies
  if (quantitySettings?.distributionStrategy && quantitySettings.distributionStrategy !== "sequential") {
    // For non-sequential strategies, use the appropriate distribution function
    switch (quantitySettings.distributionStrategy) {
      case "clustered":
        return clusterDistribution(designs, canvasWidth, canvasHeight, spacing, allowedRotations, quantitySettings, dtfOptions);
      case "distributed":
        return distributedPlacement(designs, canvasWidth, canvasHeight, spacing, allowedRotations, quantitySettings, dtfOptions);
      case "mixed":
        return mixedDistribution(designs, canvasWidth, canvasHeight, spacing, allowedRotations, quantitySettings, dtfOptions);
    }
  }

  // Default sequential placement with first-fit positioning
  const placements: DesignPlacement[] = [];
  const placedRectangles: Array<{ x: number, y: number, width: number, height: number }> = [];

  // Sort designs by area (largest first) for better packing
  let sortedDesigns = [...designs];
  if (quantitySettings?.prioritizeDesignsByQuantity) {
    sortedDesigns = sortedDesigns.sort((a, b) => b.copies - a.copies);
  } else {
    sortedDesigns = sortedDesigns.sort((a, b) => (b.width * b.height) - (a.width * a.height));
  }

  sortedDesigns.forEach(design => {
    for (let copyIndex = 0; copyIndex < design.copies; copyIndex++) {
      const firstPosition = findFirstFitPosition(
        design,
        placedRectangles,
        canvasWidth,
        canvasHeight,
        spacing,
        allowedRotations,
        dtfOptions
      );

      if (firstPosition) {
        const placement: DesignPlacement = {
          designId: design.id,
          x: firstPosition.x,
          y: firstPosition.y,
          width: firstPosition.width,
          height: firstPosition.height,
          rotation: firstPosition.rotation
        };

        placements.push(placement);
        placedRectangles.push({
          x: firstPosition.x,
          y: firstPosition.y,
          width: firstPosition.width + spacing,
          height: firstPosition.height + spacing
        });
      }
    }
  });

  return placements;
}

/**
 * Find the first fit position for a design, trying all rotations
 * When DTF options provided, evaluates all candidates using placement scoring and returns best
 * Otherwise uses first available space found (optimized for speed with early termination)
 */
function findFirstFitPosition(
  design: Design,
  placedRectangles: Array<{ x: number, y: number, width: number, height: number }>,
  canvasWidth: number,
  canvasHeight: number,
  spacing: number,
  allowedRotations: number[] = [0, 90],
  dtfOptions?: DTFOptimizationOptions
): { x: number, y: number, width: number, height: number, rotation: number } | null {
  
  const rotations = allowedRotations.map(rotation => {
    const isRotated = rotation === 90 || rotation === 270;
    return {
      width: isRotated ? design.height : design.width,
      height: isRotated ? design.width : design.height,
      rotation
    };
  });

  // Use DTF scoring if options provided, otherwise use first-fit with early termination
  if (dtfOptions) {
    let bestPosition: { x: number, y: number, width: number, height: number, rotation: number } | null = null;
    let bestScore = Infinity;
    
    rotations.forEach(({ width, height, rotation }) => {
      // Roll-aware dimension checking
      let maxWidth: number;
      let maxHeight: number;
      
      if (dtfOptions?.rollMode === "roll") {
        // Roll mode: use rollWidth for width constraint, unlimited height (or maxLinearMeters)
        maxWidth = dtfOptions.rollWidth || canvasWidth;
        
        if (dtfOptions.maxLinearMeters) {
          maxHeight = dtfOptions.maxLinearMeters * 1000; // Convert meters to mm
        } else {
          maxHeight = 10000; // Default reasonable limit: 10 meters
        }
      } else {
        // Sheet mode: use canvas dimensions
        maxWidth = canvasWidth;
        maxHeight = canvasHeight;
      }
      
      if (width > maxWidth || height > maxHeight) return;

      const candidatePositions = generateCandidatePositions(
        width, 
        height, 
        placedRectangles, 
        canvasWidth, 
        canvasHeight,
        dtfOptions
      );

      candidatePositions.forEach(position => {
        const rect = { x: position.x, y: position.y, width: width + spacing, height: height + spacing };
        
        if (!hasCollision(rect, placedRectangles)) {
          // Use DTF placement scoring for optimal positioning
          const score = calculatePlacementScore(
            design,
            position.x,
            position.y,
            width,
            height,
            rotation,
            placedRectangles,
            canvasWidth,
            canvasHeight,
            dtfOptions
          );
          
          if (score < bestScore) {
            bestPosition = { x: position.x, y: position.y, width, height, rotation };
            bestScore = score;
          }
        }
      });
    });
    
    return bestPosition;
  } else {
    // Fallback to original first-fit with early termination when no DTF options
    // Try rotations in order and return the first fit found (early termination)
    for (const { width, height, rotation } of rotations) {
      // Roll-aware dimension checking
      let maxWidth: number;
      let maxHeight: number;
      
      if (dtfOptions?.rollMode === "roll") {
        // Roll mode: use rollWidth for width constraint, unlimited height (or maxLinearMeters)
        maxWidth = dtfOptions.rollWidth || canvasWidth;
        
        if (dtfOptions.maxLinearMeters) {
          maxHeight = dtfOptions.maxLinearMeters * 1000; // Convert meters to mm
        } else {
          maxHeight = 10000; // Default reasonable limit: 10 meters
        }
      } else {
        // Sheet mode: use canvas dimensions
        maxWidth = canvasWidth;
        maxHeight = canvasHeight;
      }
      
      if (width > maxWidth || height > maxHeight) continue;

      const candidatePositions = generateCandidatePositions(
        width, 
        height, 
        placedRectangles, 
        canvasWidth, 
        canvasHeight,
        dtfOptions
      );

      // Sort candidates for First Fit: top-left first for consistent, fast placement
      candidatePositions.sort((a, b) => {
        if (a.y !== b.y) return a.y - b.y; // Top first (smaller y)
        return a.x - b.x; // Then left first (smaller x)
      });

      // Early termination: return first valid position found
      for (const position of candidatePositions) {
        const rect = { x: position.x, y: position.y, width: width + spacing, height: height + spacing };
        
        if (!hasCollision(rect, placedRectangles)) {
          return { x: position.x, y: position.y, width, height, rotation };
        }
      }
    }
  }

  return null;
}

// DTF-Specific Optimization Functions

/**
 * Calculate DTF-aware placement score for a position
 * Lower scores are better (minimize cost, waste, complexity)
 */
export function calculatePlacementScore(
  design: Design,
  x: number,
  y: number,
  width: number,
  height: number,
  rotation: number,
  placedRectangles: Array<{ x: number, y: number, width: number, height: number }>,
  canvasWidth: number,
  canvasHeight: number,
  dtfOptions?: DTFOptimizationOptions
): number {
  // Default weights if not provided
  const defaultWeights = {
    wasteCost: 0.3,
    boundingWaste: 0.15, // Reduced to prevent double-counting with material cost
    grain: 0.25, // Added dedicated grain weight
    adjacency: 0.15,
    distance: 0.1,
    cutComplexity: 0.05
  };
  
  const weights = { ...defaultWeights, ...(dtfOptions?.weights || {}) };
  
  let totalScore = 0;
  
  // 1. Material Cost Score - Normalized incremental area cost
  const rawMaterialCostScore = calculateMaterialCostScore(
    x, y, width, height, placedRectangles, dtfOptions, canvasWidth, canvasHeight
  );
  const normalizedMaterialScore = normalizeMaterialCostScore(rawMaterialCostScore, width, height, dtfOptions);
  totalScore += normalizedMaterialScore * weights.wasteCost;
  
  // 2. Bounding Box Waste Score - Normalized (only in sheet mode to prevent double-counting)
  let normalizedBoundingScore = 0;
  if (dtfOptions?.rollMode !== "roll") {
    const rawBoundingWasteScore = calculateBoundingBoxWaste(
      x, y, width, height, placedRectangles, canvasWidth, canvasHeight
    );
    normalizedBoundingScore = normalizeBoundingWasteScore(rawBoundingWasteScore, canvasWidth, canvasHeight);
  }
  totalScore += normalizedBoundingScore * weights.boundingWaste;
  
  // 3. Grain Direction Score - Normalized grain compliance penalty
  const rawGrainScore = calculateGrainDirectionScore(
    rotation, dtfOptions?.feedDirection, dtfOptions?.allowedRotationPolicy, width, height
  );
  const normalizedGrainScore = rawGrainScore / 1000; // Normalize 0-1000 to 0-1
  totalScore += normalizedGrainScore * weights.grain; // Use dedicated grain weight
  
  // 4. Adjacency Score - Normalized bonus for edge-sharing placement
  const rawAdjacencyScore = calculateAdjacencyScore(
    x, y, width, height, placedRectangles
  );
  const normalizedAdjacencyScore = normalizeAdjacencyScore(rawAdjacencyScore, width, height);
  totalScore -= normalizedAdjacencyScore * weights.adjacency; // Negative = bonus
  
  // 5. Distance Score - Normalized distance penalty
  const rawDistanceScore = calculateDistanceScore(
    x, y, width, height, placedRectangles, canvasWidth, canvasHeight
  );
  const normalizedDistanceScore = normalizeDistanceScore(rawDistanceScore, canvasWidth, canvasHeight);
  totalScore += normalizedDistanceScore * weights.distance;
  
  // 6. Cut Complexity Score - Normalized boundary fragmentation penalty
  const rawCutComplexityScore = calculateCutComplexityScore(
    x, y, width, height, placedRectangles, canvasWidth, canvasHeight
  );
  const normalizedCutScore = rawCutComplexityScore / 40; // Normalize assuming max ~4 segments × 10 penalty
  totalScore += normalizedCutScore * weights.cutComplexity;
  
  return totalScore;
}

/**
 * Calculate material cost score based on incremental area usage with proper film unit support
 */
function calculateMaterialCostScore(
  x: number,
  y: number,
  width: number,
  height: number,
  placedRectangles: Array<{ x: number, y: number, width: number, height: number }>,
  dtfOptions?: DTFOptimizationOptions,
  canvasWidth?: number,
  canvasHeight?: number
): number {
  // Default values
  const filmCostPerUnit = dtfOptions?.filmCostPerM2 || 50;
  const filmUnit = dtfOptions?.filmUnit || "m2"; // Default to m2
  const rollMode = dtfOptions?.rollMode || "sheet";
  
  // Unit conversion factor (mm² to target unit)
  const unitConversionFactor = filmUnit === "ft2" ? (1 / 92903.04) : (1 / 1000000); // mm² to ft² or m²
  
  if (rollMode === "roll") {
    // Roll mode: minimize height increase (linear meter usage)
    const currentHeight = placedRectangles.length > 0 
      ? Math.max(...placedRectangles.map(r => r.y + r.height))
      : 0;
    const newHeight = Math.max(currentHeight, y + height);
    const heightIncrease = Math.max(0, newHeight - currentHeight);
    
    // Use fixed roll width from options with proper fallback chain
    const rollWidth = dtfOptions?.rollWidth ?? canvasWidth ?? 610; // Default 610mm (24") roll width
    
    // Cost = height increase × roll width × cost per unit (convert mm² to target unit)
    return heightIncrease * rollWidth * unitConversionFactor * filmCostPerUnit;
  } else {
    // Sheet mode: use actual item area (not bounding box to prevent double-counting)
    const itemArea = width * height;
    return itemArea * unitConversionFactor * filmCostPerUnit;
  }
}

/**
 * Calculate grain direction compliance score
 */
function calculateGrainDirectionScore(
  rotation: number,
  feedDirection?: FeedDirection,
  rotationPolicy?: RotationPolicy,
  width?: number,
  height?: number
): number {
  if (!rotationPolicy || rotationPolicy === "unrestricted") {
    return 0; // No penalty
  }
  
  let penalty = 0;
  
  switch (rotationPolicy) {
    case "none":
      // Only 0° allowed
      penalty = rotation === 0 ? 0 : 1000; // Heavy penalty
      break;
      
    case "minimal":
      // 0° and 180° preferred, 90°/270° penalized
      penalty = (rotation === 90 || rotation === 270) ? 500 : 0;
      break;
      
    case "grain-aligned":
      // Long edge should align with feed direction
      if (!width || !height) {
        penalty = 0; // No penalty if dimensions not available
        break;
      }
      const isLongEdgeAligned = feedDirection === "horizontal" 
        ? (width >= height && (rotation === 0 || rotation === 180)) ||
          (width < height && (rotation === 90 || rotation === 270))
        : (height >= width && (rotation === 0 || rotation === 180)) ||
          (height < width && (rotation === 90 || rotation === 270));
      penalty = isLongEdgeAligned ? 0 : 300;
      break;
  }
  
  return penalty;
}

/**
 * Calculate adjacency bonus for edge-sharing placements
 */
function calculateAdjacencyScore(
  x: number,
  y: number,
  width: number,
  height: number,
  placedRectangles: Array<{ x: number, y: number, width: number, height: number }>
): number {
  let adjacencyBonus = 0;
  const tolerance = 1; // 1mm tolerance for edge alignment
  
  placedRectangles.forEach(rect => {
    // Check for shared edges
    const rightEdgeShared = Math.abs((rect.x + rect.width) - x) <= tolerance &&
      ((rect.y <= y + height && rect.y + rect.height >= y));
    
    const leftEdgeShared = Math.abs(rect.x - (x + width)) <= tolerance &&
      ((rect.y <= y + height && rect.y + rect.height >= y));
      
    const topEdgeShared = Math.abs(rect.y - (y + height)) <= tolerance &&
      ((rect.x <= x + width && rect.x + rect.width >= x));
      
    const bottomEdgeShared = Math.abs((rect.y + rect.height) - y) <= tolerance &&
      ((rect.x <= x + width && rect.x + rect.width >= x));
    
    if (rightEdgeShared || leftEdgeShared || topEdgeShared || bottomEdgeShared) {
      // Calculate shared edge length
      const sharedLength = rightEdgeShared || leftEdgeShared
        ? Math.min(rect.y + rect.height, y + height) - Math.max(rect.y, y)
        : Math.min(rect.x + rect.width, x + width) - Math.max(rect.x, x);
      
      adjacencyBonus += Math.max(0, sharedLength) * 0.1; // Bonus proportional to shared length
    }
  });
  
  return adjacencyBonus;
}

/**
 * Calculate distance penalty from layout center
 */
function calculateDistanceScore(
  x: number,
  y: number,
  width: number,
  height: number,
  placedRectangles: Array<{ x: number, y: number, width: number, height: number }>,
  canvasWidth: number,
  canvasHeight: number
): number {
  if (placedRectangles.length === 0) {
    // First placement: prefer top-left corner
    return Math.sqrt(x * x + y * y) * 0.1;
  }
  
  // Calculate center of existing layout
  const centerX = placedRectangles.reduce((sum, r) => sum + r.x + r.width / 2, 0) / placedRectangles.length;
  const centerY = placedRectangles.reduce((sum, r) => sum + r.y + r.height / 2, 0) / placedRectangles.length;
  
  // Distance from new placement center to layout center
  const newCenterX = x + width / 2;
  const newCenterY = y + height / 2;
  const distance = Math.sqrt(
    Math.pow(newCenterX - centerX, 2) + Math.pow(newCenterY - centerY, 2)
  );
  
  return distance * 0.01; // Small penalty for distance
}

/**
 * Calculate cut complexity penalty based on boundary fragmentation with tolerance
 */
function calculateCutComplexityScore(
  x: number,
  y: number,
  width: number,
  height: number,
  placedRectangles: Array<{ x: number, y: number, width: number, height: number }>,
  canvasWidth: number,
  canvasHeight: number
): number {
  // Approximate cut complexity by counting new boundary segments
  let newBoundarySegments = 4; // New rectangle adds 4 initial segments
  let eliminatedSegments = 0;
  const tolerance = 1; // 1mm tolerance for edge alignment, consistent with adjacency
  
  placedRectangles.forEach(rect => {
    // Check if new rectangle eliminates boundary segments by covering gaps (with tolerance)
    if (Math.abs(x - (rect.x + rect.width)) <= tolerance && 
        Math.max(y, rect.y) < Math.min(y + height, rect.y + rect.height)) {
      eliminatedSegments += 1; // Right edge alignment eliminates vertical segment
    }
    
    if (Math.abs((x + width) - rect.x) <= tolerance && 
        Math.max(y, rect.y) < Math.min(y + height, rect.y + rect.height)) {
      eliminatedSegments += 1; // Left edge alignment eliminates vertical segment  
    }
    
    if (Math.abs(y - (rect.y + rect.height)) <= tolerance && 
        Math.max(x, rect.x) < Math.min(x + width, rect.x + rect.width)) {
      eliminatedSegments += 1; // Top edge alignment eliminates horizontal segment
    }
    
    if (Math.abs((y + height) - rect.y) <= tolerance && 
        Math.max(x, rect.x) < Math.min(x + width, rect.x + rect.width)) {
      eliminatedSegments += 1; // Bottom edge alignment eliminates horizontal segment
    }
  });
  
  const netComplexityIncrease = Math.max(0, newBoundarySegments - eliminatedSegments);
  return netComplexityIncrease * 10; // Penalty per new boundary segment
}

// Score Normalization Functions

/**
 * Normalize material cost score to 0-1 range
 */
function normalizeMaterialCostScore(
  rawScore: number,
  width: number,
  height: number,
  dtfOptions?: DTFOptimizationOptions
): number {
  // Normalize based on maximum possible cost for this item size
  const filmCostPerUnit = dtfOptions?.filmCostPerM2 || 50;
  const unitConversionFactor = 1 / 1000000; // mm² to m² by default
  const maxItemCost = width * height * unitConversionFactor * filmCostPerUnit;
  
  return Math.min(1.0, rawScore / Math.max(maxItemCost, 0.01)); // Prevent division by zero
}

/**
 * Normalize bounding waste score to 0-1 range
 */
function normalizeBoundingWasteScore(
  rawScore: number,
  canvasWidth: number,
  canvasHeight: number
): number {
  // Normalize based on maximum possible bounding box area increase
  const maxPossibleWaste = canvasWidth * canvasHeight;
  return Math.min(1.0, rawScore / maxPossibleWaste);
}

/**
 * Normalize adjacency score to 0-1 range
 */
function normalizeAdjacencyScore(
  rawScore: number,
  width: number,
  height: number
): number {
  // Normalize based on maximum possible adjacency (full perimeter shared)
  const maxPossibleAdjacency = 2 * (width + height) * 0.1; // Max bonus from full perimeter
  return Math.min(1.0, rawScore / Math.max(maxPossibleAdjacency, 1)); // Prevent division by zero
}

/**
 * Normalize distance score to 0-1 range
 */
function normalizeDistanceScore(
  rawScore: number,
  canvasWidth: number,
  canvasHeight: number
): number {
  // Normalize based on maximum possible distance (corner to corner)
  const maxDistance = Math.sqrt(canvasWidth * canvasWidth + canvasHeight * canvasHeight) * 0.01;
  return Math.min(1.0, rawScore / Math.max(maxDistance, 1)); // Prevent division by zero
}

// Advanced Quantity Distribution Strategies

/**
 * Clustered distribution - groups copies of the same design together
 */
function clusterDistribution(
  designs: Design[],
  canvasWidth: number,
  canvasHeight: number,
  spacing: number,
  allowedRotations: number[],
  quantitySettings: QuantitySettings,
  dtfOptions?: DTFOptimizationOptions
): DesignPlacement[] {
  const placements: DesignPlacement[] = [];
  const placedRectangles: Array<{ x: number, y: number, width: number, height: number }> = [];

  designs.forEach(design => {
    const maxClusterSize = Math.min(design.copies, quantitySettings.maxCopiesPerCluster);
    let remainingCopies = design.copies;
    
    while (remainingCopies > 0) {
      const clusterSize = Math.min(remainingCopies, maxClusterSize);
      const cluster = createCluster(
        design,
        clusterSize,
        placedRectangles,
        canvasWidth,
        canvasHeight,
        spacing,
        allowedRotations,
        quantitySettings,
        dtfOptions
      );
      
      placements.push(...cluster);
      
      // Update placed rectangles with cluster
      cluster.forEach(placement => {
        placedRectangles.push({
          x: placement.x,
          y: placement.y,
          width: placement.width + spacing,
          height: placement.height + spacing
        });
      });
      
      remainingCopies -= clusterSize;
    }
  });

  return placements;
}

/**
 * Distributed placement - spreads copies evenly across the canvas
 */
function distributedPlacement(
  designs: Design[],
  canvasWidth: number,
  canvasHeight: number,
  spacing: number,
  allowedRotations: number[],
  quantitySettings: QuantitySettings,
  dtfOptions?: DTFOptimizationOptions
): DesignPlacement[] {
  const placements: DesignPlacement[] = [];
  const placedRectangles: Array<{ x: number, y: number, width: number, height: number }> = [];

  // Calculate grid for even distribution
  const totalCopies = designs.reduce((sum, d) => sum + d.copies, 0);
  const gridCols = Math.ceil(Math.sqrt(totalCopies));
  const gridRows = Math.ceil(totalCopies / gridCols);
  
  const cellWidth = canvasWidth / gridCols;
  const cellHeight = canvasHeight / gridRows;
  
  let copyIndex = 0;
  
  designs.forEach(design => {
    for (let i = 0; i < design.copies; i++) {
      const gridX = copyIndex % gridCols;
      const gridY = Math.floor(copyIndex / gridCols);
      
      const targetX = gridX * cellWidth;
      const targetY = gridY * cellHeight;
      
      const position = findNearestPosition(
        design,
        targetX,
        targetY,
        placedRectangles,
        canvasWidth,
        canvasHeight,
        spacing,
        allowedRotations,
        dtfOptions
      );
      
      if (position) {
        const placement: DesignPlacement = {
          designId: design.id,
          x: position.x,
          y: position.y,
          width: position.width,
          height: position.height,
          rotation: position.rotation
        };
        
        placements.push(placement);
        placedRectangles.push({
          x: position.x,
          y: position.y,
          width: position.width + spacing,
          height: position.height + spacing
        });
      }
      
      copyIndex++;
    }
  });

  return placements;
}

/**
 * Mixed distribution - combines strategies based on copy count
 */
function mixedDistribution(
  designs: Design[],
  canvasWidth: number,
  canvasHeight: number,
  spacing: number,
  allowedRotations: number[],
  quantitySettings: QuantitySettings,
  dtfOptions?: DTFOptimizationOptions
): DesignPlacement[] {
  const placements: DesignPlacement[] = [];
  
  // Separate designs by copy count
  const highQuantityDesigns = designs.filter(d => d.copies >= quantitySettings.maxCopiesPerCluster);
  const lowQuantityDesigns = designs.filter(d => d.copies < quantitySettings.maxCopiesPerCluster);
  
  // Use clustered approach for high-quantity designs
  const clusteredPlacements = clusterDistribution(
    highQuantityDesigns,
    canvasWidth,
    canvasHeight,
    spacing,
    allowedRotations,
    quantitySettings,
    dtfOptions
  );
  
  // Use distributed approach for low-quantity designs
  const distributedPlacements = distributedPlacement(
    lowQuantityDesigns,
    canvasWidth,
    canvasHeight,
    spacing,
    allowedRotations,
    quantitySettings,
    dtfOptions
  );
  
  return [...clusteredPlacements, ...distributedPlacements];
}

/**
 * Create a cluster of copies for a single design
 */
function createCluster(
  design: Design,
  clusterSize: number,
  placedRectangles: Array<{ x: number, y: number, width: number, height: number }>,
  canvasWidth: number,
  canvasHeight: number,
  spacing: number,
  allowedRotations: number[],
  quantitySettings: QuantitySettings,
  dtfOptions?: DTFOptimizationOptions
): DesignPlacement[] {
  const cluster: DesignPlacement[] = [];
  const clusterRectangles = [...placedRectangles];
  
  // Find optimal cluster configuration (rows x cols)
  const clusterCols = Math.ceil(Math.sqrt(clusterSize));
  const clusterRows = Math.ceil(clusterSize / clusterCols);
  
  // Find best position for cluster start
  const firstPosition = findBottomLeftPosition(
    design,
    clusterRectangles,
    canvasWidth,
    canvasHeight,
    spacing,
    allowedRotations,
    dtfOptions
  );
  
  if (!firstPosition) return cluster;
  
  // Place copies in cluster formation
  let placedCount = 0;
  for (let row = 0; row < clusterRows && placedCount < clusterSize; row++) {
    for (let col = 0; col < clusterCols && placedCount < clusterSize; col++) {
      const x = firstPosition.x + col * (firstPosition.width + quantitySettings.minSpacingBetweenCopies);
      const y = firstPosition.y + row * (firstPosition.height + quantitySettings.minSpacingBetweenCopies);
      
      // Check if position is valid
      if (x + firstPosition.width <= canvasWidth && y + firstPosition.height <= canvasHeight) {
        const rect = {
          x,
          y,
          width: firstPosition.width + spacing,
          height: firstPosition.height + spacing
        };
        
        if (!hasCollision(rect, clusterRectangles)) {
          cluster.push({
            designId: design.id,
            x,
            y,
            width: firstPosition.width,
            height: firstPosition.height,
            rotation: firstPosition.rotation
          });
          
          clusterRectangles.push(rect);
          placedCount++;
        }
      }
    }
  }
  
  return cluster;
}

/**
 * Find nearest valid position to target coordinates
 */
function findNearestPosition(
  design: Design,
  targetX: number,
  targetY: number,
  placedRectangles: Array<{ x: number, y: number, width: number, height: number }>,
  canvasWidth: number,
  canvasHeight: number,
  spacing: number,
  allowedRotations: number[],
  dtfOptions?: DTFOptimizationOptions
): { x: number, y: number, width: number, height: number, rotation: number } | null {
  const rotations = allowedRotations.map(rotation => {
    const isRotated = rotation === 90 || rotation === 270;
    return {
      width: isRotated ? design.height : design.width,
      height: isRotated ? design.width : design.height,
      rotation
    };
  });

  let bestPosition: { x: number, y: number, width: number, height: number, rotation: number } | null = null;
  let minDistance = Infinity;

  rotations.forEach(({ width, height, rotation }) => {
    // Roll-aware dimension checking
    let maxWidth: number;
    let maxHeight: number;
    
    if (dtfOptions?.rollMode === "roll") {
      // Roll mode: use rollWidth for width constraint, unlimited height (or maxLinearMeters)
      maxWidth = dtfOptions.rollWidth || canvasWidth;
      
      if (dtfOptions.maxLinearMeters) {
        maxHeight = dtfOptions.maxLinearMeters * 1000; // Convert meters to mm
      } else {
        maxHeight = 10000; // Default reasonable limit: 10 meters
      }
    } else {
      // Sheet mode: use canvas dimensions
      maxWidth = canvasWidth;
      maxHeight = canvasHeight;
    }
    
    if (width > maxWidth || height > maxHeight) return;

    const candidatePositions = generateCandidatePositions(
      width,
      height,
      placedRectangles,
      canvasWidth,
      canvasHeight,
      dtfOptions
    );

    candidatePositions.forEach(position => {
      if (!hasCollision(
        { x: position.x, y: position.y, width: width + spacing, height: height + spacing },
        placedRectangles
      )) {
        const distance = Math.sqrt(
          Math.pow(position.x - targetX, 2) + Math.pow(position.y - targetY, 2)
        );
        
        if (distance < minDistance) {
          bestPosition = { ...position, width, height, rotation };
          minDistance = distance;
        }
      }
    });
  });

  return bestPosition;
}

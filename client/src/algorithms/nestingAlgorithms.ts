import type { Design } from "@shared/schema";
import type { DesignPlacement, QuantitySettings } from "@/types/dtf";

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
  quantitySettings?: QuantitySettings
): DesignPlacement[] {
  // Check if we should use special distribution strategies
  if (quantitySettings?.distributionStrategy && quantitySettings.distributionStrategy !== "sequential") {
    switch (quantitySettings.distributionStrategy) {
      case "clustered":
        return clusterDistribution(designs, canvasWidth, canvasHeight, spacing, allowedRotations, quantitySettings);
      case "distributed":
        return distributedPlacement(designs, canvasWidth, canvasHeight, spacing, allowedRotations, quantitySettings);
      case "mixed":
        return mixedDistribution(designs, canvasWidth, canvasHeight, spacing, allowedRotations, quantitySettings);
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
 * Bottom-left means highest y value (bottom) then leftmost x value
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
  let lowestY = -1;  // Start with invalid Y, looking for highest valid Y (bottom)
  let leftmostX = canvasWidth;

  rotations.forEach(({ width, height, rotation }) => {
    if (width > canvasWidth || height > canvasHeight) return;

    const candidatePositions = generateCandidatePositions(
      width, 
      height, 
      placedRectangles, 
      canvasWidth, 
      canvasHeight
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

  return bestPosition;
}

/**
 * Generate smart candidate positions based on placed rectangles' edges
 * This replaces brute force O(W×H) search with efficient edge-based positioning
 */
function generateCandidatePositions(
  width: number,
  height: number,
  placedRectangles: Array<{ x: number, y: number, width: number, height: number }>,
  canvasWidth: number,
  canvasHeight: number
): Array<{ x: number, y: number }> {
  const candidates: Array<{ x: number, y: number }> = [];
  
  // Always try origin as a candidate
  candidates.push({ x: 0, y: 0 });
  
  // Generate candidates from edges of placed rectangles
  placedRectangles.forEach(rect => {
    // Right edge positions (x = rect.x + rect.width)
    const rightX = rect.x + rect.width;
    if (rightX + width <= canvasWidth) {
      candidates.push({ x: rightX, y: rect.y });  // Same Y as existing rect
      candidates.push({ x: rightX, y: 0 });       // Top of canvas
      
      // Bottom edge of existing rect
      const bottomY = rect.y + rect.height;
      if (bottomY + height <= canvasHeight) {
        candidates.push({ x: rightX, y: bottomY });
      }
    }
    
    // Bottom edge positions (y = rect.y + rect.height) 
    const bottomY = rect.y + rect.height;
    if (bottomY + height <= canvasHeight) {
      candidates.push({ x: rect.x, y: bottomY }); // Same X as existing rect
      candidates.push({ x: 0, y: bottomY });      // Left edge of canvas
    }
  });
  
  // Remove duplicates and invalid positions
  const uniqueCandidates = candidates.filter((candidate, index, array) => {
    // Check bounds
    if (candidate.x < 0 || candidate.y < 0 || 
        candidate.x + width > canvasWidth || 
        candidate.y + height > canvasHeight) {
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
  quantitySettings?: QuantitySettings
): DesignPlacement[] {
  // Check if we should use special distribution strategies
  if (quantitySettings?.distributionStrategy && quantitySettings.distributionStrategy !== "sequential") {
    // For non-sequential strategies, use the appropriate distribution function
    switch (quantitySettings.distributionStrategy) {
      case "clustered":
        return clusterDistribution(designs, canvasWidth, canvasHeight, spacing, allowedRotations, quantitySettings);
      case "distributed":
        return distributedPlacement(designs, canvasWidth, canvasHeight, spacing, allowedRotations, quantitySettings);
      case "mixed":
        return mixedDistribution(designs, canvasWidth, canvasHeight, spacing, allowedRotations, quantitySettings);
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
 * Find the best fit position for a design, trying all rotations
 * Best fit minimizes wasted space by calculating actual bounding box area increase
 */
function findBestFitPosition(
  design: Design,
  placedRectangles: Array<{ x: number, y: number, width: number, height: number }>,
  canvasWidth: number,
  canvasHeight: number,
  spacing: number,
  allowedRotations: number[] = [0, 90]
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
  let smallestWasteArea = Infinity;

  rotations.forEach(({ width, height, rotation }) => {
    if (width > canvasWidth || height > canvasHeight) return;

    const candidatePositions = generateCandidatePositions(
      width, 
      height, 
      placedRectangles, 
      canvasWidth, 
      canvasHeight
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
  quantitySettings?: QuantitySettings
): DesignPlacement[] {
  // Check if we should use special distribution strategies
  if (quantitySettings?.distributionStrategy && quantitySettings.distributionStrategy !== "sequential") {
    // For non-sequential strategies, use the appropriate distribution function
    switch (quantitySettings.distributionStrategy) {
      case "clustered":
        return clusterDistribution(designs, canvasWidth, canvasHeight, spacing, allowedRotations, quantitySettings);
      case "distributed":
        return distributedPlacement(designs, canvasWidth, canvasHeight, spacing, allowedRotations, quantitySettings);
      case "mixed":
        return mixedDistribution(designs, canvasWidth, canvasHeight, spacing, allowedRotations, quantitySettings);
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
        allowedRotations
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
 * First fit uses the first available space found (optimized for speed)
 * Uses smart candidate positions with early termination for maximum performance
 */
function findFirstFitPosition(
  design: Design,
  placedRectangles: Array<{ x: number, y: number, width: number, height: number }>,
  canvasWidth: number,
  canvasHeight: number,
  spacing: number,
  allowedRotations: number[] = [0, 90]
): { x: number, y: number, width: number, height: number, rotation: number } | null {
  
  const rotations = allowedRotations.map(rotation => {
    const isRotated = rotation === 90 || rotation === 270;
    return {
      width: isRotated ? design.height : design.width,
      height: isRotated ? design.width : design.height,
      rotation
    };
  });

  // Try rotations in order and return the first fit found (early termination)
  for (const { width, height, rotation } of rotations) {
    if (width > canvasWidth || height > canvasHeight) continue;

    const candidatePositions = generateCandidatePositions(
      width, 
      height, 
      placedRectangles, 
      canvasWidth, 
      canvasHeight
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

  return null;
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
  quantitySettings: QuantitySettings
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
        quantitySettings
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
  quantitySettings: QuantitySettings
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
        allowedRotations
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
  quantitySettings: QuantitySettings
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
    quantitySettings
  );
  
  // Use distributed approach for low-quantity designs
  const distributedPlacements = distributedPlacement(
    lowQuantityDesigns,
    canvasWidth,
    canvasHeight,
    spacing,
    allowedRotations,
    quantitySettings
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
  quantitySettings: QuantitySettings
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
    allowedRotations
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
  allowedRotations: number[]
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
    if (width > canvasWidth || height > canvasHeight) return;

    const candidatePositions = generateCandidatePositions(
      width,
      height,
      placedRectangles,
      canvasWidth,
      canvasHeight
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

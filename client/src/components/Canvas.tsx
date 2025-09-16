import { useEffect, useRef, useState, useCallback, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ZoomIn, ZoomOut, Home, Maximize, FileText, FolderOpen, Bot, ChevronDown, Settings, Grid3X3 } from "lucide-react";
import type { CanvasSettings, DesignPlacement, EfficiencyMetrics, DTFEfficiencyMetrics, WarningsSummary, DTFOptimizationOptions } from "@/types/dtf";
import type { Design } from "@shared/schema";
import { bottomLeftFill, bestFitDecreasing, firstFitDecreasing } from "@/algorithms/nestingAlgorithms";
import { 
  calculateEfficiency, 
  mmToPixels, 
  pixelsToMm,
  detectDesignViolations,
  detectPlacementViolations,
  generateWarningsSummary,
  getEffectiveRect,
  violatesBoundary,
  violatesSpacing,
  designsOverlap
} from "@/algorithms/geometryUtils";
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

interface CanvasProps {
  settings: CanvasSettings;
  designs: Design[];
  placedInstances?: DesignPlacement[];
  selectedDesignId: string | null;
  onDesignSelect: (id: string | null) => void;
  onDesignPlacementChange: (designId: string, placement: Partial<DesignPlacement>) => void;
  onEfficiencyUpdate: (metrics: DTFEfficiencyMetrics) => void;
  onSettingsChange: (updates: Partial<CanvasSettings>) => void;
  onAutoNest?: () => void;
  onWarningsUpdate?: (warnings: WarningsSummary) => void;
  onUploadDesigns?: (files: FileList) => void;
  onDesignDelete?: (designId: string) => void;
  onDesignDuplicate?: (designId: string) => void;
  dtfOptions?: DTFOptimizationOptions;
}

export default function Canvas({ 
  settings, 
  designs, 
  placedInstances = [],
  selectedDesignId, 
  onDesignSelect,
  onDesignPlacementChange,
  onEfficiencyUpdate,
  onSettingsChange,
  onAutoNest,
  onWarningsUpdate,
  onUploadDesigns,
  onDesignDelete,
  onDesignDuplicate,
  dtfOptions
}: CanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isDragOverCanvas, setIsDragOverCanvas] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [dragDesignId, setDragDesignId] = useState<string | null>(null);
  const [selectedDesignIds, setSelectedDesignIds] = useState<Set<string>>(new Set());
  const [isMultiSelectMode, setIsMultiSelectMode] = useState(false);
  const [snapToGrid, setSnapToGrid] = useState(true);
  const [imageCache, setImageCache] = useState<Map<string, HTMLImageElement>>(new Map());

  // Load and cache design images
  const loadDesignImage = useCallback((design: Design): Promise<HTMLImageElement> => {
    return new Promise((resolve, reject) => {
      // Check if image is already cached
      if (imageCache.has(design.id)) {
        const cachedImage = imageCache.get(design.id)!;
        resolve(cachedImage);
        return;
      }

      // Load new image
      const img = new Image();
      img.onload = () => {
        setImageCache(prev => new Map(prev).set(design.id, img));
        resolve(img);
      };
      img.onerror = () => {
        console.warn(`Failed to load image for design ${design.name}`);
        reject(new Error(`Failed to load image for design ${design.name}`));
      };
      
      // Set the image source from base64 data or fallback
      if (design.fileData && design.fileData.startsWith('data:image/')) {
        img.src = design.fileData;
      } else if (design.fileData) {
        img.src = `data:image/png;base64,${design.fileData}`;
      } else {
        // Fallback: create a simple colored rectangle as data URL
        const fallbackCanvas = document.createElement('canvas');
        fallbackCanvas.width = 100;
        fallbackCanvas.height = 100;
        const ctx = fallbackCanvas.getContext('2d')!;
        ctx.fillStyle = '#3b82f6';
        ctx.fillRect(0, 0, 100, 100);
        ctx.fillStyle = 'white';
        ctx.font = '12px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(design.name, 50, 50);
        img.src = fallbackCanvas.toDataURL();
      }
    });
  }, [imageCache]);

  // Preload all design images
  useEffect(() => {
    const preloadImages = async () => {
      for (const design of designs) {
        try {
          await loadDesignImage(design);
        } catch (error) {
          console.warn(`Failed to preload image for design ${design.name}:`, error);
        }
      }
      // Trigger canvas redraw after loading images
      if (canvasRef.current) {
        const ctx = canvasRef.current.getContext('2d');
        if (ctx) {
          // Simple redraw trigger
          ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
        }
      }
    };

    if (designs.length > 0) {
      preloadImages();
    }
  }, [designs, loadDesignImage]);

  // Helper function for grid snapping
  const snapToGridPosition = (value: number, gridSize: number = 5) => {
    return snapToGrid ? Math.round(value / gridSize) * gridSize : value;
  };

  // Multi-select helper functions
  const isDesignSelected = (designId: string) => {
    return selectedDesignId === designId || selectedDesignIds.has(designId);
  };

  const handleMultiSelect = (designId: string, ctrlKey: boolean) => {
    if (ctrlKey) {
      setIsMultiSelectMode(true);
      setSelectedDesignIds(prev => {
        const newSet = new Set(prev);
        if (newSet.has(designId)) {
          newSet.delete(designId);
        } else {
          newSet.add(designId);
          if (selectedDesignId) newSet.add(selectedDesignId);
        }
        return newSet;
      });
    } else {
      setIsMultiSelectMode(false);
      setSelectedDesignIds(new Set());
      onDesignSelect(designId);
    }
  };

  const clearSelection = () => {
    setSelectedDesignIds(new Set());
    setIsMultiSelectMode(false);
    onDesignSelect(null);
  };

  const selectAllDesigns = () => {
    const allIds = new Set(designs.map(d => d.id));
    setSelectedDesignIds(allIds);
    setIsMultiSelectMode(true);
    if (designs.length > 0) {
      onDesignSelect(designs[0].id);
    }
  };

  // Calculate canvas dimensions in pixels
  const canvasPixelWidth = mmToPixels(settings.width, settings.zoom);
  const canvasPixelHeight = mmToPixels(settings.height, settings.zoom);

  // Detect violations and generate warnings - moved before drawCanvas that uses it
  const warningsSummary = useMemo(() => {
    let violations;
    if (placedInstances.length > 0) {
      violations = detectPlacementViolations(
        placedInstances,
        designs,
        settings.width,
        settings.height,
        settings.spacing
      );
    } else {
      violations = detectDesignViolations(
        designs,
        settings.width,
        settings.height,
        settings.spacing
      );
    }
    return generateWarningsSummary(violations);
  }, [designs, placedInstances, settings.width, settings.height, settings.spacing]);

  // Main canvas drawing function - placed after warningsSummary that it references
  const drawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Set canvas size
    canvas.width = canvasPixelWidth;
    canvas.height = canvasPixelHeight;

    // Clear canvas
    ctx.fillStyle = '#1f1f1f'; // Dark background
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw grid - HMR-safe call
    if (typeof drawGrid === 'function') {
      drawGrid(ctx, canvas.width, canvas.height);
    }

    // Draw designs or placed instances - HMR-safe calls
    if (placedInstances.length > 0) {
      // Render placed instances when auto-nesting has been performed
      placedInstances.forEach(instance => {
        const design = designs.find(d => d.id === instance.designId);
        if (design && typeof drawPlacedInstance === 'function') {
          drawPlacedInstance(ctx, design, instance);
        }
      });
    } else {
      // Render original designs in their default positions
      designs.forEach(design => {
        if (typeof drawDesign === 'function') {
          drawDesign(ctx, design);
        }
      });
    }

    // Draw warning overlays - HMR-safe call
    if (typeof drawWarnings === 'function') {
      drawWarnings(ctx);
    }

    // Highlight all selected designs (primary selection + multi-select)
    const allSelectedIds = new Set();
    if (selectedDesignId) allSelectedIds.add(selectedDesignId);
    Array.from(selectedDesignIds).forEach(id => allSelectedIds.add(id));
    
    Array.from(allSelectedIds).forEach(designId => {
      if (placedInstances.length > 0) {
        // Highlight placed instances - HMR-safe call
        const selectedInstances = placedInstances.filter(i => i.designId === designId);
        selectedInstances.forEach(instance => {
          const design = designs.find(d => d.id === instance.designId);
          if (design && typeof highlightPlacedInstance === 'function') {
            highlightPlacedInstance(ctx, design, instance);
          }
        });
      } else {
        // Highlight original design - HMR-safe call
        const selectedDesign = designs.find(d => d.id === designId);
        if (selectedDesign && typeof highlightDesign === 'function') {
          highlightDesign(ctx, selectedDesign);
        }
      }
    });
    
    // Draw group bounding box for multiple selections
    if (typeof drawGroupBoundingBox === 'function') {
      drawGroupBoundingBox(ctx);
    }
  }, [canvasPixelWidth, canvasPixelHeight, designs, placedInstances, selectedDesignId, selectedDesignIds, isMultiSelectMode, settings.zoom, warningsSummary]);


  // Update parent with warnings
  useEffect(() => {
    if (onWarningsUpdate) {
      onWarningsUpdate(warningsSummary);
    }
  }, [warningsSummary, onWarningsUpdate]);

  // HMR-safe hoisted function declarations - moved above drawCanvas for stability
  function drawGrid(ctx: CanvasRenderingContext2D, width: number, height: number) {
    const gridSize = mmToPixels(10, settings.zoom); // 10mm grid
    
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.lineWidth = 1;
    
    // Vertical lines
    for (let x = 0; x <= width; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    
    // Horizontal lines
    for (let y = 0; y <= height; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
  }

  function drawWarningIcon(
    ctx: CanvasRenderingContext2D, 
    type: string, 
    x: number, 
    y: number
  ) {
    const size = 16;
    
    ctx.save();
    
    // Set icon background
    let bgColor: string;
    let iconColor = '#ffffff';
    
    switch (type) {
      case 'boundary':
      case 'overlap':
        bgColor = '#dc2626';
        break;
      case 'spacing':
        bgColor = '#f59e0b';
        break;
      default:
        bgColor = '#6b7280';
    }
    
    // Draw icon background
    ctx.fillStyle = bgColor;
    ctx.fillRect(x, y, size, size);
    
    // Draw warning symbol (triangle with exclamation)
    ctx.fillStyle = iconColor;
    ctx.font = '12px Inter';
    ctx.textAlign = 'center';
    ctx.fillText('!', x + size / 2, y + size / 2 + 4);
    
    ctx.restore();
  }

  function drawViolationOverlay(
    ctx: CanvasRenderingContext2D, 
    design: Design, 
    item: Design | DesignPlacement, 
    violation: any
  ) {
    const rect = getEffectiveRect(item);
    const x = mmToPixels(rect.x, settings.zoom);
    const y = mmToPixels(rect.y, settings.zoom);
    const width = mmToPixels(rect.width, settings.zoom);
    const height = mmToPixels(rect.height, settings.zoom);

    ctx.save();

    // Set colors based on violation type
    let strokeColor: string;
    let fillColor: string;
    let lineWidth = 3;

    switch (violation.type) {
      case 'boundary':
        strokeColor = '#ef4444'; // Red
        fillColor = 'rgba(239, 68, 68, 0.2)';
        lineWidth = 4;
        break;
      case 'overlap':
        strokeColor = '#dc2626'; // Dark red
        fillColor = 'rgba(220, 38, 38, 0.3)';
        lineWidth = 3;
        break;
      case 'spacing':
        strokeColor = '#f59e0b'; // Amber
        fillColor = 'rgba(245, 158, 11, 0.2)';
        lineWidth = 2;
        break;
      default:
        strokeColor = '#6b7280'; // Gray
        fillColor = 'rgba(107, 114, 128, 0.2)';
    }

    // Draw warning overlay
    ctx.fillStyle = fillColor;
    ctx.fillRect(x, y, width, height);

    // Draw warning border
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = lineWidth;
    ctx.setLineDash([5, 5]); // Dashed line
    ctx.strokeRect(x, y, width, height);

    // Draw warning icon/indicator - HMR-safe call
    if (typeof drawWarningIcon === 'function') {
      drawWarningIcon(ctx, violation.type, x + width - 20, y + 5);
    }

    ctx.restore();
  }

  function drawWarnings(ctx: CanvasRenderingContext2D) {
    if (!warningsSummary || warningsSummary.totalViolations === 0) return;

    warningsSummary.violations.forEach(violation => {
      if (placedInstances.length > 0) {
        // Handle placed instances violations
        const instances = placedInstances.filter(i => i.designId === violation.designId);
        instances.forEach(instance => {
          const design = designs.find(d => d.id === instance.designId);
          if (design && typeof drawViolationOverlay === 'function') {
            drawViolationOverlay(ctx, design, instance, violation);
          }
        });
      } else {
        // Handle original design violations
        const design = designs.find(d => d.id === violation.designId);
        if (design && typeof drawViolationOverlay === 'function') {
          drawViolationOverlay(ctx, design, design, violation);
        }
      }
    });
  }

  function drawDesign(ctx: CanvasRenderingContext2D, design: Design) {
    const x = mmToPixels(design.x, settings.zoom);
    const y = mmToPixels(design.y, settings.zoom);
    const width = mmToPixels(design.width, settings.zoom);
    const height = mmToPixels(design.height, settings.zoom);
    const rotation = design.rotation || 0;

    // Save the current context state
    ctx.save();

    // Calculate center point for rotation
    const centerX = x + width / 2;
    const centerY = y + height / 2;

    // Apply rotation if needed
    if (rotation !== 0) {
      ctx.translate(centerX, centerY);
      ctx.rotate((rotation * Math.PI) / 180);
      ctx.translate(-centerX, -centerY);
    }

    // For 90° or 270° rotations, we need to adjust the drawing position
    let drawX = x;
    let drawY = y;
    let drawWidth = width;
    let drawHeight = height;

    if (rotation === 90 || rotation === 270) {
      // Swap dimensions and adjust position to keep centered
      drawWidth = height;
      drawHeight = width;
      drawX = centerX - drawWidth / 2;
      drawY = centerY - drawHeight / 2;
    }

    // Try to draw the actual image if available
    const cachedImage = imageCache.get(design.id);
    if (cachedImage) {
      // Draw the actual design image
      ctx.drawImage(cachedImage, drawX, drawY, drawWidth, drawHeight);
      
      // Add selection overlay if selected
      const isSelected = isDesignSelected(design.id);
      if (isSelected) {
        ctx.fillStyle = 'rgba(59, 130, 246, 0.3)';
        ctx.fillRect(drawX, drawY, drawWidth, drawHeight);
      }
    } else {
      // Fallback to colored rectangle while image loads
      const isSelected = isDesignSelected(design.id);
      ctx.fillStyle = isSelected ? '#3b82f6' : 'rgba(59, 130, 246, 0.8)';
      ctx.fillRect(drawX, drawY, drawWidth, drawHeight);
      
      // Design name
      ctx.fillStyle = 'white';
      ctx.font = '12px Inter';
      ctx.textAlign = 'center';
      ctx.fillText(design.name, centerX, centerY + 4);
    }

    // Border for all designs
    ctx.strokeStyle = isDesignSelected(design.id) ? '#f59e0b' : '#3b82f6';
    ctx.lineWidth = 2;
    ctx.strokeRect(drawX, drawY, drawWidth, drawHeight);

    // Copies indicator (always draw at top-right, accounting for rotation)
    if (design.copies > 1) {
      ctx.fillStyle = '#10b981';
      const indicatorWidth = 20;
      const indicatorHeight = 16;
      const indicatorX = drawX + drawWidth - indicatorWidth;
      const indicatorY = drawY;
      
      ctx.fillRect(indicatorX, indicatorY, indicatorWidth, indicatorHeight);
      ctx.fillStyle = 'white';
      ctx.font = '10px Inter';
      ctx.fillText(`${design.copies}x`, indicatorX + indicatorWidth / 2, indicatorY + indicatorHeight / 2 + 3);
    }

    // Restore the context state
    ctx.restore();
  }

  function highlightDesign(ctx: CanvasRenderingContext2D, design: Design) {
    const x = mmToPixels(design.x, settings.zoom);
    const y = mmToPixels(design.y, settings.zoom);
    const width = mmToPixels(design.width, settings.zoom);
    const height = mmToPixels(design.height, settings.zoom);
    const rotation = design.rotation || 0;

    // Save the current context state
    ctx.save();

    // Calculate center point for rotation
    const centerX = x + width / 2;
    const centerY = y + height / 2;

    // Apply rotation if needed
    if (rotation !== 0) {
      ctx.translate(centerX, centerY);
      ctx.rotate((rotation * Math.PI) / 180);
      ctx.translate(-centerX, -centerY);
    }

    // For 90° or 270° rotations, we need to adjust the drawing position
    let drawX = x;
    let drawY = y;
    let drawWidth = width;
    let drawHeight = height;

    if (rotation === 90 || rotation === 270) {
      // Swap dimensions and adjust position to keep centered
      drawWidth = height;
      drawHeight = width;
      drawX = centerX - drawWidth / 2;
      drawY = centerY - drawHeight / 2;
    }

    // Selection border
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 3;
    ctx.strokeRect(drawX - 2, drawY - 2, drawWidth + 4, drawHeight + 4);

    // Resize handles
    const handleSize = 8;
    ctx.fillStyle = '#f59e0b';
    
    // Corner handles
    ctx.fillRect(drawX - handleSize/2, drawY - handleSize/2, handleSize, handleSize);
    ctx.fillRect(drawX + drawWidth - handleSize/2, drawY - handleSize/2, handleSize, handleSize);
    ctx.fillRect(drawX - handleSize/2, drawY + drawHeight - handleSize/2, handleSize, handleSize);
    ctx.fillRect(drawX + drawWidth - handleSize/2, drawY + drawHeight - handleSize/2, handleSize, handleSize);

    // Restore the context state
    ctx.restore();
  }

  function drawPlacedInstance(ctx: CanvasRenderingContext2D, design: Design, instance: DesignPlacement) {
    const x = mmToPixels(instance.x, settings.zoom);
    const y = mmToPixels(instance.y, settings.zoom);
    const width = mmToPixels(instance.width, settings.zoom);
    const height = mmToPixels(instance.height, settings.zoom);
    const rotation = instance.rotation || 0;

    // Save the current context state
    ctx.save();

    // Calculate center point for rotation
    const centerX = x + width / 2;
    const centerY = y + height / 2;

    // Apply rotation if needed
    if (rotation !== 0) {
      ctx.translate(centerX, centerY);
      ctx.rotate((rotation * Math.PI) / 180);
      ctx.translate(-centerX, -centerY);
    }

    // For 90° or 270° rotations, we need to adjust the drawing position
    let drawX = x;
    let drawY = y;
    let drawWidth = width;
    let drawHeight = height;

    if (rotation === 90 || rotation === 270) {
      // Swap dimensions and adjust position to keep centered
      drawWidth = height;
      drawHeight = width;
      drawX = centerX - drawWidth / 2;
      drawY = centerY - drawHeight / 2;
    }

    // Try to draw the actual image if available
    const cachedImage = imageCache.get(design.id);
    if (cachedImage) {
      // Draw the actual design image
      ctx.drawImage(cachedImage, drawX, drawY, drawWidth, drawHeight);
      
      // Add selection overlay if selected
      const isSelected = isDesignSelected(design.id);
      if (isSelected) {
        ctx.fillStyle = 'rgba(59, 130, 246, 0.3)';
        ctx.fillRect(drawX, drawY, drawWidth, drawHeight);
      }
    } else {
      // Fallback to colored rectangle while image loads
      const isSelected = isDesignSelected(design.id);
      ctx.fillStyle = isSelected ? '#3b82f6' : 'rgba(59, 130, 246, 0.8)';
      ctx.fillRect(drawX, drawY, drawWidth, drawHeight);
      
      // Design name
      ctx.fillStyle = 'white';
      ctx.font = '12px Inter';
      ctx.textAlign = 'center';
      ctx.fillText(design.name, centerX, centerY + 4);
    }

    // Border for all instances
    ctx.strokeStyle = isDesignSelected(design.id) ? '#f59e0b' : '#3b82f6';
    ctx.lineWidth = 2;
    ctx.strokeRect(drawX, drawY, drawWidth, drawHeight);

    // Instance indicator (show instance number)
    const instanceIndex = placedInstances.filter(p => p.designId === design.id).indexOf(instance) + 1;
    if (placedInstances.filter(p => p.designId === design.id).length > 1) {
      ctx.fillStyle = '#10b981';
      const indicatorWidth = 20;
      const indicatorHeight = 16;
      const indicatorX = drawX + drawWidth - indicatorWidth;
      const indicatorY = drawY;
      
      ctx.fillRect(indicatorX, indicatorY, indicatorWidth, indicatorHeight);
      ctx.fillStyle = 'white';
      ctx.font = '10px Inter';
      ctx.fillText(`${instanceIndex}`, indicatorX + indicatorWidth / 2, indicatorY + indicatorHeight / 2 + 3);
    }

    // Restore the context state
    ctx.restore();
  }

  function highlightPlacedInstance(ctx: CanvasRenderingContext2D, design: Design, instance: DesignPlacement) {
    const x = mmToPixels(instance.x, settings.zoom);
    const y = mmToPixels(instance.y, settings.zoom);
    const width = mmToPixels(instance.width, settings.zoom);
    const height = mmToPixels(instance.height, settings.zoom);
    const rotation = instance.rotation || 0;

    // Save the current context state
    ctx.save();

    // Calculate center point for rotation
    const centerX = x + width / 2;
    const centerY = y + height / 2;

    // Apply rotation if needed
    if (rotation !== 0) {
      ctx.translate(centerX, centerY);
      ctx.rotate((rotation * Math.PI) / 180);
      ctx.translate(-centerX, -centerY);
    }

    // For 90° or 270° rotations, we need to adjust the drawing position
    let drawX = x;
    let drawY = y;
    let drawWidth = width;
    let drawHeight = height;

    if (rotation === 90 || rotation === 270) {
      // Swap dimensions and adjust position to keep centered
      drawWidth = height;
      drawHeight = width;
      drawX = centerX - drawWidth / 2;
      drawY = centerY - drawHeight / 2;
    }

    // Selection border
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 3;
    ctx.strokeRect(drawX - 2, drawY - 2, drawWidth + 4, drawHeight + 4);

    // Resize handles
    const handleSize = 8;
    ctx.fillStyle = '#f59e0b';
    
    // Corner handles
    ctx.fillRect(drawX - handleSize/2, drawY - handleSize/2, handleSize, handleSize);
    ctx.fillRect(drawX + drawWidth - handleSize/2, drawY - handleSize/2, handleSize, handleSize);
    ctx.fillRect(drawX - handleSize/2, drawY + drawHeight - handleSize/2, handleSize, handleSize);
    ctx.fillRect(drawX + drawWidth - handleSize/2, drawY + drawHeight - handleSize/2, handleSize, handleSize);

    // Restore the context state
    ctx.restore();
  }

  function drawGroupBoundingBox(ctx: CanvasRenderingContext2D) {
    if (!isMultiSelectMode || selectedDesignIds.size < 2) return;

    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;

    // Calculate bounding box for all selected designs
    const allSelectedIds = selectedDesignId ? new Set([...Array.from(selectedDesignIds), selectedDesignId]) : selectedDesignIds;
    
    Array.from(allSelectedIds).forEach(designId => {
      if (placedInstances.length > 0) {
        const instances = placedInstances.filter(i => i.designId === designId);
        instances.forEach(instance => {
          const rotation = instance.rotation || 0;
          let effectiveWidth = instance.width;
          let effectiveHeight = instance.height;
          let effectiveX = instance.x;
          let effectiveY = instance.y;
          
          if (rotation === 90 || rotation === 270) {
            effectiveWidth = instance.height;
            effectiveHeight = instance.width;
            const centerX = instance.x + instance.width / 2;
            const centerY = instance.y + instance.height / 2;
            effectiveX = centerX - effectiveWidth / 2;
            effectiveY = centerY - effectiveHeight / 2;
          }
          
          minX = Math.min(minX, effectiveX);
          minY = Math.min(minY, effectiveY);
          maxX = Math.max(maxX, effectiveX + effectiveWidth);
          maxY = Math.max(maxY, effectiveY + effectiveHeight);
        });
      } else {
        const design = designs.find(d => d.id === designId);
        if (design) {
          const rotation = design.rotation || 0;
          let effectiveWidth = design.width;
          let effectiveHeight = design.height;
          let effectiveX = design.x;
          let effectiveY = design.y;
          
          if (rotation === 90 || rotation === 270) {
            effectiveWidth = design.height;
            effectiveHeight = design.width;
            const centerX = design.x + design.width / 2;
            const centerY = design.y + design.height / 2;
            effectiveX = centerX - effectiveWidth / 2;
            effectiveY = centerY - effectiveHeight / 2;
          }
          
          minX = Math.min(minX, effectiveX);
          minY = Math.min(minY, effectiveY);
          maxX = Math.max(maxX, effectiveX + effectiveWidth);
          maxY = Math.max(maxY, effectiveY + effectiveHeight);
        }
      }
    });

    if (minX === Infinity) return;

    // Convert to pixels
    const pixelMinX = mmToPixels(minX, settings.zoom);
    const pixelMinY = mmToPixels(minY, settings.zoom);
    const pixelMaxX = mmToPixels(maxX, settings.zoom);
    const pixelMaxY = mmToPixels(maxY, settings.zoom);
    
    const boundingWidth = pixelMaxX - pixelMinX;
    const boundingHeight = pixelMaxY - pixelMinY;

    ctx.save();
    
    // Draw group bounding box
    ctx.strokeStyle = '#10b981'; // Green color for group selection
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 4]); // Dashed line pattern
    ctx.strokeRect(pixelMinX - 4, pixelMinY - 4, boundingWidth + 8, boundingHeight + 8);
    
    // Draw group selection handles
    const handleSize = 10;
    ctx.fillStyle = '#10b981';
    ctx.setLineDash([]); // Reset dash pattern
    
    // Corner handles
    ctx.fillRect(pixelMinX - 4 - handleSize/2, pixelMinY - 4 - handleSize/2, handleSize, handleSize);
    ctx.fillRect(pixelMaxX + 4 - handleSize/2, pixelMinY - 4 - handleSize/2, handleSize, handleSize);
    ctx.fillRect(pixelMinX - 4 - handleSize/2, pixelMaxY + 4 - handleSize/2, handleSize, handleSize);
    ctx.fillRect(pixelMaxX + 4 - handleSize/2, pixelMaxY + 4 - handleSize/2, handleSize, handleSize);
    
    // Add selection count indicator
    ctx.fillStyle = '#10b981';
    const indicatorWidth = 40;
    const indicatorHeight = 20;
    const indicatorX = pixelMaxX + 8;
    const indicatorY = pixelMinY - 4;
    
    ctx.fillRect(indicatorX, indicatorY, indicatorWidth, indicatorHeight);
    ctx.fillStyle = 'white';
    ctx.font = '12px Inter';
    ctx.textAlign = 'center';
    ctx.fillText(`${allSelectedIds.size}`, indicatorX + indicatorWidth / 2, indicatorY + indicatorHeight / 2 + 4);
    
    ctx.restore();
  }


  const getDesignAtPoint = (x: number, y: number): Design | null => {
    const mmX = pixelsToMm(x, settings.zoom);
    const mmY = pixelsToMm(y, settings.zoom);

    if (placedInstances.length > 0) {
      // Check placed instances in reverse order (top to bottom)
      for (let i = placedInstances.length - 1; i >= 0; i--) {
        const instance = placedInstances[i];
        const design = designs.find(d => d.id === instance.designId);
        if (!design) continue;
        
        const rotation = instance.rotation || 0;
        
        // For rotated instances, we need to check against the effective bounding box
        let instanceWidth = instance.width;
        let instanceHeight = instance.height;
        let instanceX = instance.x;
        let instanceY = instance.y;
        
        if (rotation === 90 || rotation === 270) {
          // For 90° or 270° rotations, dimensions are swapped
          instanceWidth = instance.height;
          instanceHeight = instance.width;
          // Adjust position to account for the rotation center
          const centerX = instance.x + instance.width / 2;
          const centerY = instance.y + instance.height / 2;
          instanceX = centerX - instanceWidth / 2;
          instanceY = centerY - instanceHeight / 2;
        }
        
        if (mmX >= instanceX && mmX <= instanceX + instanceWidth &&
            mmY >= instanceY && mmY <= instanceY + instanceHeight) {
          return design;
        }
      }
    } else {
      // Check original designs in reverse order (top to bottom)
      for (let i = designs.length - 1; i >= 0; i--) {
        const design = designs[i];
        const rotation = design.rotation || 0;
        
        // For rotated designs, we need to check against the effective bounding box
        let designWidth = design.width;
        let designHeight = design.height;
        let designX = design.x;
        let designY = design.y;
        
        if (rotation === 90 || rotation === 270) {
          // For 90° or 270° rotations, dimensions are swapped
          designWidth = design.height;
          designHeight = design.width;
          // Adjust position to account for the rotation center
          const centerX = design.x + design.width / 2;
          const centerY = design.y + design.height / 2;
          designX = centerX - designWidth / 2;
          designY = centerY - designHeight / 2;
        }
        
        if (mmX >= designX && mmX <= designX + designWidth &&
            mmY >= designY && mmY <= designY + designHeight) {
          return design;
        }
      }
    }
    return null;
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const clickedDesign = getDesignAtPoint(x, y);
    
    if (clickedDesign) {
      handleMultiSelect(clickedDesign.id, e.ctrlKey || e.metaKey);
      setIsDragging(true);
      setDragDesignId(clickedDesign.id);
      setDragOffset({
        x: x - mmToPixels(clickedDesign.x, settings.zoom),
        y: y - mmToPixels(clickedDesign.y, settings.zoom)
      });
    } else {
      if (!e.ctrlKey && !e.metaKey) {
        clearSelection();
      }
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDragging || !dragDesignId) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const newX = pixelsToMm(x - dragOffset.x, settings.zoom);
    const newY = pixelsToMm(y - dragOffset.y, settings.zoom);

    const design = designs.find(d => d.id === dragDesignId);
    if (!design) return;

    // Apply snap to grid if enabled
    const snappedX = snapToGridPosition(newX);
    const snappedY = snapToGridPosition(newY);

    // Boundary checking
    const maxX = settings.width - design.width;
    const maxY = settings.height - design.height;
    
    const clampedX = Math.max(0, Math.min(snappedX, maxX));
    const clampedY = Math.max(0, Math.min(snappedY, maxY));

    // Move all selected designs if in multi-select mode
    const deltaX = clampedX - design.x;
    const deltaY = clampedY - design.y;

    if (isMultiSelectMode && selectedDesignIds.size > 0) {
      // Move all selected designs
      Array.from(selectedDesignIds).forEach(designId => {
        if (designId !== dragDesignId) {
          const otherDesign = designs.find(d => d.id === designId);
          if (otherDesign) {
            const newOtherX = Math.max(0, Math.min(otherDesign.x + deltaX, settings.width - otherDesign.width));
            const newOtherY = Math.max(0, Math.min(otherDesign.y + deltaY, settings.height - otherDesign.height));
            onDesignPlacementChange(designId, { x: newOtherX, y: newOtherY });
          }
        }
      });
    }

    onDesignPlacementChange(dragDesignId, { x: clampedX, y: clampedY });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
    setDragDesignId(null);
  };

  const handleAutoNest = () => {
    // Call parent's onAutoNest if provided, otherwise use internal algorithm
    if (onAutoNest) {
      onAutoNest();
      return;
    }

    // Select algorithm based on settings
    let algorithmFn;
    switch (settings.algorithm) {
      case "best-fit":
        algorithmFn = bestFitDecreasing;
        break;
      case "first-fit":
        algorithmFn = firstFitDecreasing;
        break;
      case "bottom-left":
      default:
        algorithmFn = bottomLeftFill;
        break;
    }

    const placements = algorithmFn(designs, settings.width, settings.height, settings.spacing, settings.rotationAngles);
    placements.forEach(placement => {
      onDesignPlacementChange(placement.designId, placement);
    });
  };

  const handleExportPDF = async () => {
    if (!canvasRef.current) return;

    try {
      // Capture the canvas content
      const canvas = canvasRef.current;
      const canvasData = canvas.toDataURL('image/png', 1.0);
      
      // Calculate PDF dimensions (convert mm to points for jsPDF)
      const mmToPt = 2.834645669; // conversion factor
      const pdfWidth = settings.width * mmToPt;
      const pdfHeight = settings.height * mmToPt;
      
      // Create PDF with custom dimensions
      const pdf = new jsPDF({
        orientation: pdfWidth > pdfHeight ? 'landscape' : 'portrait',
        unit: 'pt',
        format: [pdfWidth, pdfHeight]
      });
      
      // Add the canvas image to the PDF
      pdf.addImage(canvasData, 'PNG', 0, 0, pdfWidth, pdfHeight, undefined, 'FAST');
      
      // Add metadata
      const currentDate = new Date().toISOString().split('T')[0];
      const filename = `DTF_Layout_${currentDate}_${settings.width}x${settings.height}mm.pdf`;
      
      // Add title and info
      pdf.setFontSize(10);
      pdf.setTextColor(100, 100, 100);
      const titleY = pdfHeight - 10;
      pdf.text(`Generated: ${new Date().toLocaleString()}`, 10, titleY);
      pdf.text(`Canvas: ${settings.width}×${settings.height}mm`, pdfWidth - 150, titleY);
      
      // Download the PDF
      pdf.save(filename);
      
    } catch (error) {
      console.error('Error exporting PDF:', error);
    }
  };

  const handleZoomIn = () => {
    const newZoom = Math.min(settings.zoom + 25, 400);
    onSettingsChange({ zoom: newZoom });
  };

  const handleZoomOut = () => {
    const newZoom = Math.max(settings.zoom - 25, 25);
    onSettingsChange({ zoom: newZoom });
  };

  const handleFitToScreen = () => {
    // Calculate zoom to fit canvas in viewport
    const container = canvasRef.current?.parentElement?.parentElement; // Get the flex-1 container
    if (!container) return;
    
    const containerRect = container.getBoundingClientRect();
    // Account for container padding and some margin for the canvas border/shadow
    const maxWidth = containerRect.width - 40; // p-4 padding (16px each side) + border/shadow margin
    const maxHeight = containerRect.height - 40;
    
    // Calculate what zoom level would fit the canvas in the available space
    const scaleX = maxWidth / mmToPixels(settings.width, 100);
    const scaleY = maxHeight / mmToPixels(settings.height, 100);
    const scale = Math.min(scaleX, scaleY);
    
    // Ensure zoom stays within reasonable bounds
    const newZoom = Math.max(25, Math.min(400, scale * 100));
    onSettingsChange({ zoom: newZoom });
  };

  const handleResetZoom = () => {
    onSettingsChange({ zoom: 100 });
  };

  // Upload handler
  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };
  
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && onUploadDesigns) {
      onUploadDesigns(files);
    }
    // Reset the input so the same file can be selected again
    if (e.target) {
      e.target.value = '';
    }
  };

  // Canvas drag & drop handlers
  const handleCanvasDragOver = (e: React.DragEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOverCanvas(true);
  };

  const handleCanvasDragLeave = (e: React.DragEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOverCanvas(false);
  };

  const handleCanvasDrop = (e: React.DragEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOverCanvas(false);
    
    const files = e.dataTransfer.files;
    if (files && files.length > 0 && onUploadDesigns) {
      onUploadDesigns(files);
    }
  };


  // Update efficiency metrics
  useEffect(() => {
    const effectiveDesigns = placedInstances.length > 0 
      ? placedInstances.map(instance => {
          const design = designs.find(d => d.id === instance.designId);
          return design ? {
            ...design,
            x: instance.x,
            y: instance.y,
            width: instance.width,
            height: instance.height,
            rotation: instance.rotation
          } : null;
        }).filter(Boolean) as Design[]
      : designs;
    
    const metrics = calculateEfficiency(effectiveDesigns, settings, dtfOptions, placedInstances);
    onEfficiencyUpdate(metrics);
  }, [designs, placedInstances, settings, dtfOptions, onEfficiencyUpdate]);

  // Keyboard controls for canvas manipulation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore keyboard shortcuts when user is typing in input fields
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }

      switch (e.key) {
        case 'Delete':
        case 'Backspace':
          if (selectedDesignId && onDesignDelete) {
            e.preventDefault();
            onDesignDelete(selectedDesignId);
            clearSelection();
          }
          break;
          
        case 'Escape':
          e.preventDefault();
          clearSelection();
          break;
          
        case 'a':
        case 'A':
          if (e.ctrlKey || e.metaKey) {
            e.preventDefault();
            selectAllDesigns();
          }
          break;
          
        case 'd':
        case 'D':
          if ((e.ctrlKey || e.metaKey) && selectedDesignId && onDesignDuplicate) {
            e.preventDefault();
            onDesignDuplicate(selectedDesignId);
          }
          break;
          
        case 'g':
        case 'G':
          if (e.ctrlKey || e.metaKey) {
            e.preventDefault();
            setSnapToGrid(prev => !prev);
          }
          break;
          
        case 'ArrowUp':
          if (selectedDesignId) {
            e.preventDefault();
            moveSelectedDesigns(0, -1);
          }
          break;
          
        case 'ArrowDown':
          if (selectedDesignId) {
            e.preventDefault();
            moveSelectedDesigns(0, 1);
          }
          break;
          
        case 'ArrowLeft':
          if (selectedDesignId) {
            e.preventDefault();
            moveSelectedDesigns(-1, 0);
          }
          break;
          
        case 'ArrowRight':
          if (selectedDesignId) {
            e.preventDefault();
            moveSelectedDesigns(1, 0);
          }
          break;
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [selectedDesignId, selectedDesignIds, isMultiSelectMode, onDesignDelete, onDesignDuplicate]);

  // Helper function to move selected designs with keyboard
  const moveSelectedDesigns = (deltaX: number, deltaY: number) => {
    const moveDistance = 1; // 1mm precision movement
    const actualDeltaX = deltaX * moveDistance;
    const actualDeltaY = deltaY * moveDistance;

    if (isMultiSelectMode && selectedDesignIds.size > 0) {
      // Move all selected designs
      Array.from(selectedDesignIds).forEach(designId => {
        const design = designs.find(d => d.id === designId);
        if (design) {
          const newX = Math.max(0, Math.min(design.x + actualDeltaX, settings.width - design.width));
          const newY = Math.max(0, Math.min(design.y + actualDeltaY, settings.height - design.height));
          onDesignPlacementChange(designId, { x: newX, y: newY });
        }
      });
    } else if (selectedDesignId) {
      // Move single selected design
      const design = designs.find(d => d.id === selectedDesignId);
      if (design) {
        const newX = Math.max(0, Math.min(design.x + actualDeltaX, settings.width - design.width));
        const newY = Math.max(0, Math.min(design.y + actualDeltaY, settings.height - design.height));
        onDesignPlacementChange(selectedDesignId, { x: newX, y: newY });
      }
    }
  };

  // Redraw canvas when settings, designs, or images change
  useEffect(() => {
    drawCanvas();
  }, [drawCanvas, imageCache]);

  return (
    <>
      {/* Canvas Toolbar */}
      <div className="bg-card border-b border-border p-3 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <Button 
              variant="ghost" 
              size="icon" 
              onClick={handleZoomOut}
              data-testid="button-zoom-out"
            >
              <ZoomOut className="h-4 w-4" />
            </Button>
            <span className="text-sm text-muted-foreground min-w-16 text-center">
              {settings.zoom}%
            </span>
            <Button 
              variant="ghost" 
              size="icon" 
              onClick={handleZoomIn}
              data-testid="button-zoom-in"
            >
              <ZoomIn className="h-4 w-4" />
            </Button>
          </div>
          <div className="h-4 w-px bg-border"></div>
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={handleFitToScreen}
            data-testid="button-fit-screen"
          >
            <Maximize className="h-4 w-4" />
          </Button>
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={handleResetZoom}
            data-testid="button-reset-view"
          >
            <Home className="h-4 w-4" />
          </Button>
          <div className="h-4 w-px bg-border"></div>
          <Button 
            variant={snapToGrid ? "default" : "ghost"}
            size="icon" 
            onClick={() => setSnapToGrid(prev => !prev)}
            className={snapToGrid ? "bg-primary text-primary-foreground" : ""}
            data-testid="button-snap-to-grid"
            title={`Snap to Grid ${snapToGrid ? 'ON' : 'OFF'} (Ctrl+G)`}
          >
            <Grid3X3 className="h-4 w-4" />
          </Button>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="text-sm text-muted-foreground">
            Canvas: <span className="text-foreground font-medium">
              {settings.width}×{settings.height}{settings.unit}
            </span>
          </div>
          <div className="h-4 w-px bg-border"></div>
          <Button 
            className="bg-gradient-to-r from-blue-500 to-blue-700 hover:from-blue-600 hover:to-blue-800 text-white shadow-lg hover:shadow-xl transition-all duration-200 hover:scale-105"
            style={{ width: '120px', height: '36px' }}
            onClick={handleUploadClick}
            data-testid="button-upload-designs"
          >
            <FolderOpen className="w-4 h-4 mr-2" />
            Upload Designs
          </Button>
          <div className="h-4 w-px bg-border"></div>
          
          {/* Auto-Nest Controls Group */}
          <div className="flex items-center gap-2">
            {/* Algorithm Selection */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button 
                  variant="outline" 
                  size="sm"
                  className="h-9 px-3 gap-1"
                  data-testid="dropdown-algorithm"
                >
                  <Settings className="w-4 h-4" />
                  {settings.algorithm === 'bottom-left' ? 'Bottom-Left' :
                   settings.algorithm === 'best-fit' ? 'Best Fit' :
                   settings.algorithm === 'first-fit' ? 'First Fit' : 'Algorithm'}
                  <ChevronDown className="w-3 h-3" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start">
                <DropdownMenuItem 
                  onClick={() => onSettingsChange({ algorithm: 'bottom-left' })}
                  data-testid="algorithm-bottom-left"
                  className={settings.algorithm === 'bottom-left' ? 'bg-accent' : ''}
                >
                  <div className="flex flex-col">
                    <span className="font-medium">Bottom-Left Fill</span>
                    <span className="text-xs text-muted-foreground">Fast, good for simple layouts</span>
                  </div>
                </DropdownMenuItem>
                <DropdownMenuItem 
                  onClick={() => onSettingsChange({ algorithm: 'best-fit' })}
                  data-testid="algorithm-best-fit"
                  className={settings.algorithm === 'best-fit' ? 'bg-accent' : ''}
                >
                  <div className="flex flex-col">
                    <span className="font-medium">Best Fit Decreasing</span>
                    <span className="text-xs text-muted-foreground">Higher efficiency, slower</span>
                  </div>
                </DropdownMenuItem>
                <DropdownMenuItem 
                  onClick={() => onSettingsChange({ algorithm: 'first-fit' })}
                  data-testid="algorithm-first-fit"
                  className={settings.algorithm === 'first-fit' ? 'bg-accent' : ''}
                >
                  <div className="flex flex-col">
                    <span className="font-medium">First Fit Decreasing</span>
                    <span className="text-xs text-muted-foreground">Balanced speed and quality</span>
                  </div>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            
            {/* Spacing Control */}
            <div className="flex items-center gap-1">
              <Label htmlFor="spacing-input" className="text-xs text-muted-foreground whitespace-nowrap">
                Gap:
              </Label>
              <Input
                id="spacing-input"
                type="number"
                min="0"
                max="50"
                step="0.5"
                value={settings.spacing}
                onChange={(e) => onSettingsChange({ spacing: parseFloat(e.target.value) || 0 })}
                className="w-16 h-9 text-sm"
                data-testid="input-spacing"
              />
              <span className="text-xs text-muted-foreground">{settings.unit}</span>
            </div>
            
            {/* Auto-Nest Button */}
            <Button 
              className="bg-orange-500 hover:bg-orange-600 text-white shadow-lg hover:shadow-xl transition-all duration-200 hover:scale-105" 
              onClick={handleAutoNest}
              disabled={designs.length === 0}
              data-testid="button-auto-nest"
            >
              <Bot className="w-4 h-4 mr-2" />
              Auto-Nest
            </Button>
          </div>
          
          <div className="h-4 w-px bg-border"></div>
          <Button 
            className="bg-success hover:bg-success/90" 
            onClick={handleExportPDF}
            data-testid="button-export-pdf"
          >
            <FileText className="w-4 h-4 mr-2" />
            Export PDF
          </Button>
        </div>
      </div>

      {/* Canvas Container */}
      <div className="flex-1 p-4 overflow-auto bg-muted/10 flex items-center justify-center">
        <div className="relative">
          <canvas
            ref={canvasRef}
            className="border-2 border-border rounded-lg shadow-lg cursor-pointer"
            style={{ 
              backgroundImage: `
                linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px),
                linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)
              `,
              backgroundSize: '20px 20px'
            }}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            onDragOver={handleCanvasDragOver}
            onDragLeave={handleCanvasDragLeave}
            onDrop={handleCanvasDrop}
            data-testid="canvas-main"
          />
          
          {/* Drag & Drop Overlay - shows when no designs and dragging */}
          {(designs.length === 0 || isDragOverCanvas) && (
            <div 
              className={`
                absolute inset-0 flex items-center justify-center rounded-lg transition-all duration-200 pointer-events-none
                ${isDragOverCanvas 
                  ? 'bg-blue-50/90 dark:bg-blue-900/30 border-2 border-dashed border-blue-500' 
                  : designs.length === 0 
                    ? 'bg-gray-50/70 dark:bg-gray-800/70 border-2 border-dashed border-gray-300 dark:border-gray-600' 
                    : ''
                }
              `}
            >
              <div className="text-center p-8">
                <div className={`p-4 rounded-full mb-4 mx-auto w-16 h-16 flex items-center justify-center ${
                  isDragOverCanvas 
                    ? 'bg-blue-100 dark:bg-blue-800/50'
                    : 'bg-gray-200 dark:bg-gray-700'
                }`}>
                  <FolderOpen className={`w-8 h-8 ${
                    isDragOverCanvas 
                      ? 'text-blue-600 dark:text-blue-400'
                      : 'text-gray-500 dark:text-gray-400'
                  }`} />
                </div>
                <h3 className={`text-lg font-semibold mb-2 ${
                  isDragOverCanvas 
                    ? 'text-blue-700 dark:text-blue-300'
                    : 'text-gray-700 dark:text-gray-300'
                }`}>
                  {isDragOverCanvas ? 'Drop your design files here' : 'Start by uploading designs'}
                </h3>
                <p className={`text-sm ${
                  isDragOverCanvas 
                    ? 'text-blue-600 dark:text-blue-400'
                    : 'text-gray-500 dark:text-gray-400'
                }`}>
                  {isDragOverCanvas 
                    ? 'Release to upload PNG, JPG, or SVG files'
                    : 'Drag & drop files here or use the Upload Designs button'
                  }
                </p>
              </div>
            </div>
          )}
          
          {/* Rulers */}
          <div className="absolute -top-6 left-0 right-0 flex justify-between text-xs text-muted-foreground px-2">
            {Array.from({ length: 6 }, (_, i) => (
              <span key={i}>{Math.round(i * settings.width / 5)}{settings.unit}</span>
            ))}
          </div>
          <div className="absolute -left-8 top-0 bottom-0 flex flex-col justify-between text-xs text-muted-foreground py-2">
            {Array.from({ length: 6 }, (_, i) => (
              <span key={i}>{Math.round(i * settings.height / 5)}{settings.unit}</span>
            ))}
          </div>
        </div>
      </div>
      
      {/* Hidden file input for upload functionality */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept=".png,.jpg,.jpeg,.svg"
        className="hidden"
        onChange={handleFileChange}
        data-testid="file-input-upload"
      />
    </>
  );
}

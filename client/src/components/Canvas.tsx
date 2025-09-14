import { useEffect, useRef, useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { ZoomIn, ZoomOut, Home, Maximize, FileText } from "lucide-react";
import type { CanvasSettings, DesignPlacement, EfficiencyMetrics } from "@/types/dtf";
import type { Design } from "@shared/schema";
import { bottomLeftFill } from "@/algorithms/nestingAlgorithms";
import { calculateEfficiency, mmToPixels, pixelsToMm } from "@/algorithms/geometryUtils";

interface CanvasProps {
  settings: CanvasSettings;
  designs: Design[];
  selectedDesignId: string | null;
  onDesignSelect: (id: string | null) => void;
  onDesignPlacementChange: (designId: string, placement: Partial<DesignPlacement>) => void;
  onEfficiencyUpdate: (metrics: EfficiencyMetrics) => void;
  onSettingsChange: (updates: Partial<CanvasSettings>) => void;
}

export default function Canvas({ 
  settings, 
  designs, 
  selectedDesignId, 
  onDesignSelect,
  onDesignPlacementChange,
  onEfficiencyUpdate,
  onSettingsChange
}: CanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [dragDesignId, setDragDesignId] = useState<string | null>(null);

  // Calculate canvas dimensions in pixels
  const canvasPixelWidth = mmToPixels(settings.width, settings.zoom);
  const canvasPixelHeight = mmToPixels(settings.height, settings.zoom);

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

    // Draw grid
    drawGrid(ctx, canvas.width, canvas.height);

    // Draw designs
    designs.forEach(design => drawDesign(ctx, design));

    // Highlight selected design
    if (selectedDesignId) {
      const selectedDesign = designs.find(d => d.id === selectedDesignId);
      if (selectedDesign) {
        highlightDesign(ctx, selectedDesign);
      }
    }
  }, [canvasPixelWidth, canvasPixelHeight, designs, selectedDesignId, settings.zoom]);

  const drawGrid = (ctx: CanvasRenderingContext2D, width: number, height: number) => {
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
  };

  const drawDesign = (ctx: CanvasRenderingContext2D, design: Design) => {
    const x = mmToPixels(design.x, settings.zoom);
    const y = mmToPixels(design.y, settings.zoom);
    const width = mmToPixels(design.width, settings.zoom);
    const height = mmToPixels(design.height, settings.zoom);

    // Design background
    ctx.fillStyle = design.id === selectedDesignId ? '#3b82f6' : 'rgba(59, 130, 246, 0.8)';
    ctx.fillRect(x, y, width, height);

    // Border
    ctx.strokeStyle = '#3b82f6';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, width, height);

    // Design name
    ctx.fillStyle = 'white';
    ctx.font = '12px Inter';
    ctx.textAlign = 'center';
    ctx.fillText(design.name, x + width / 2, y + height / 2);

    // Copies indicator
    if (design.copies > 1) {
      ctx.fillStyle = '#10b981';
      ctx.fillRect(x + width - 20, y, 20, 16);
      ctx.fillStyle = 'white';
      ctx.font = '10px Inter';
      ctx.fillText(`${design.copies}x`, x + width - 10, y + 12);
    }
  };

  const highlightDesign = (ctx: CanvasRenderingContext2D, design: Design) => {
    const x = mmToPixels(design.x, settings.zoom);
    const y = mmToPixels(design.y, settings.zoom);
    const width = mmToPixels(design.width, settings.zoom);
    const height = mmToPixels(design.height, settings.zoom);

    // Selection border
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 3;
    ctx.strokeRect(x - 2, y - 2, width + 4, height + 4);

    // Resize handles
    const handleSize = 8;
    ctx.fillStyle = '#f59e0b';
    
    // Corner handles
    ctx.fillRect(x - handleSize/2, y - handleSize/2, handleSize, handleSize);
    ctx.fillRect(x + width - handleSize/2, y - handleSize/2, handleSize, handleSize);
    ctx.fillRect(x - handleSize/2, y + height - handleSize/2, handleSize, handleSize);
    ctx.fillRect(x + width - handleSize/2, y + height - handleSize/2, handleSize, handleSize);
  };

  const getDesignAtPoint = (x: number, y: number): Design | null => {
    const mmX = pixelsToMm(x, settings.zoom);
    const mmY = pixelsToMm(y, settings.zoom);

    // Check designs in reverse order (top to bottom)
    for (let i = designs.length - 1; i >= 0; i--) {
      const design = designs[i];
      if (mmX >= design.x && mmX <= design.x + design.width &&
          mmY >= design.y && mmY <= design.y + design.height) {
        return design;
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
      onDesignSelect(clickedDesign.id);
      setIsDragging(true);
      setDragDesignId(clickedDesign.id);
      setDragOffset({
        x: x - mmToPixels(clickedDesign.x, settings.zoom),
        y: y - mmToPixels(clickedDesign.y, settings.zoom)
      });
    } else {
      onDesignSelect(null);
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

    // Boundary checking
    const maxX = settings.width - design.width;
    const maxY = settings.height - design.height;
    
    const clampedX = Math.max(0, Math.min(newX, maxX));
    const clampedY = Math.max(0, Math.min(newY, maxY));

    onDesignPlacementChange(dragDesignId, { x: clampedX, y: clampedY });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
    setDragDesignId(null);
  };

  const handleAutoNest = () => {
    const placements = bottomLeftFill(designs, settings.width, settings.height, settings.spacing);
    placements.forEach(placement => {
      onDesignPlacementChange(placement.designId, placement);
    });
  };

  const handleExportPDF = () => {
    // TODO: Implement PDF export with jsPDF
    console.log('Exporting to PDF...');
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
    const container = canvasRef.current?.parentElement;
    if (!container) return;
    
    const containerRect = container.getBoundingClientRect();
    const maxWidth = containerRect.width - 64; // padding
    const maxHeight = containerRect.height - 64;
    
    const scaleX = maxWidth / mmToPixels(settings.width, 100);
    const scaleY = maxHeight / mmToPixels(settings.height, 100);
    const scale = Math.min(scaleX, scaleY);
    
    const newZoom = Math.max(25, Math.min(400, scale * 100));
    onSettingsChange({ zoom: newZoom });
  };

  const handleResetZoom = () => {
    onSettingsChange({ zoom: 100 });
  };

  // Update efficiency metrics
  useEffect(() => {
    const metrics = calculateEfficiency(designs, settings);
    onEfficiencyUpdate(metrics);
  }, [designs, settings, onEfficiencyUpdate]);

  // Redraw canvas when settings or designs change
  useEffect(() => {
    drawCanvas();
  }, [drawCanvas]);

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
        </div>
        
        <div className="flex items-center gap-4">
          <div className="text-sm text-muted-foreground">
            Canvas: <span className="text-foreground font-medium">
              {settings.width}×{settings.height}{settings.unit}
            </span>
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
      <div className="flex-1 p-8 overflow-auto bg-muted/10 flex items-center justify-center">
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
            data-testid="canvas-main"
          />
          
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
    </>
  );
}

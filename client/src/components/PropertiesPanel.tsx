import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Image, Minus, Plus, RotateCw, Trash2, Copy, PiggyBank, AlertTriangle, AlertCircle, AlertOctagon, Activity, Target, Scissors, Clock, BarChart3, TrendingUp } from "lucide-react";
import type { Design } from "@shared/schema";
import type { DTFEfficiencyMetrics, WarningsSummary, DesignPlacement } from "@/types/dtf";

interface PropertiesPanelProps {
  selectedDesign: Design | undefined;
  efficiencyMetrics: DTFEfficiencyMetrics;
  warningsSummary?: WarningsSummary;
  placedInstances: DesignPlacement[];
  onDesignUpdate: (designId: string, updates: Partial<Design>) => void;
  onDesignDelete: (designId: string) => void;
  onDesignDuplicate: (designId: string) => void;
}

export default function PropertiesPanel({ 
  selectedDesign, 
  efficiencyMetrics, 
  warningsSummary,
  placedInstances,
  onDesignUpdate,
  onDesignDelete,
  onDesignDuplicate
}: PropertiesPanelProps) {
  
  const handlePositionChange = (axis: 'x' | 'y', value: string) => {
    if (!selectedDesign) return;
    const numValue = parseFloat(value);
    if (!isNaN(numValue) && numValue >= 0) {
      onDesignUpdate(selectedDesign.id, { [axis]: numValue });
    }
  };

  const handleSizeChange = (dimension: 'width' | 'height', value: string) => {
    if (!selectedDesign) return;
    const numValue = parseFloat(value);
    if (!isNaN(numValue) && numValue > 0) {
      onDesignUpdate(selectedDesign.id, { [dimension]: numValue });
    }
  };

  const handleRotation = (rotation: number) => {
    if (!selectedDesign) return;
    onDesignUpdate(selectedDesign.id, { rotation });
  };

  const handleCopiesChange = (change: number) => {
    if (!selectedDesign) return;
    const newCopies = Math.max(1, selectedDesign.copies + change);
    onDesignUpdate(selectedDesign.id, { copies: newCopies });
  };

  const handleCopiesInput = (value: string) => {
    if (!selectedDesign) return;
    const numValue = parseInt(value);
    if (!isNaN(numValue) && numValue >= 1 && numValue <= 100) {
      onDesignUpdate(selectedDesign.id, { copies: numValue });
    }
  };

  const getFileSize = (design: Design | undefined) => {
    if (!design?.fileData) return "0 KB";
    // Estimate file size from base64 data
    const sizeInBytes = Math.round((design.fileData.length * 3) / 4);
    if (sizeInBytes < 1024) return `${sizeInBytes} B`;
    if (sizeInBytes < 1024 * 1024) return `${Math.round(sizeInBytes / 1024)} KB`;
    return `${Math.round(sizeInBytes / (1024 * 1024))} MB`;
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(value);
  };

  const formatPercentage = (value: number) => {
    return `${Math.round(value * 10) / 10}%`;
  };

  /**
   * Calculate the proper cost per copy for a specific design
   * Based on area proportion and actual placed instances
   */
  const calculateCostPerCopy = (design: Design, metrics: DTFEfficiencyMetrics, instances: DesignPlacement[]): number => {
    if (!design || !metrics.costBreakdown || metrics.totalCopies === 0) return 0;
    
    // Get actual placed instances for this design
    const designInstances = instances.filter(instance => instance.designId === design.id);
    const placedCopies = designInstances.length;
    
    if (placedCopies === 0) return 0;
    
    // Calculate this design's area proportion of total placed area
    const designTotalArea = designInstances.reduce((sum, instance) => 
      sum + (instance.width * instance.height), 0
    );
    
    const totalPlacedArea = instances.reduce((sum, instance) => 
      sum + (instance.width * instance.height), 0
    );
    
    if (totalPlacedArea === 0) return 0;
    
    // Allocate costs proportionally
    const areaRatio = designTotalArea / totalPlacedArea;
    const designTotalCost = metrics.costBreakdown.totalCost * areaRatio;
    
    return designTotalCost / placedCopies;
  };

  /**
   * Calculate the total value for a specific design based on proper cost allocation
   */
  const calculateTotalDesignValue = (design: Design, metrics: DTFEfficiencyMetrics, instances: DesignPlacement[]): number => {
    if (!design) return 0;
    
    const costPerCopy = calculateCostPerCopy(design, metrics, instances);
    const designInstances = instances.filter(instance => instance.designId === design.id);
    
    return costPerCopy * designInstances.length;
  };

  return (
    <div className="w-80 bg-card border-l border-border flex flex-col">
      {/* Properties Header */}
      <div className="p-4 border-b border-border">
        <h2 className="text-lg font-semibold text-foreground">Properties</h2>
      </div>
      
      {/* Selected Design Properties */}
      <div className="p-4 border-b border-border">
        <h3 className="text-sm font-medium mb-3 text-foreground">Selected Design</h3>
        
        {selectedDesign ? (
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-primary/20 rounded-lg border border-primary/30 flex items-center justify-center">
                <Image className="w-6 h-6 text-primary" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium text-foreground" title={selectedDesign.name}>
                  {selectedDesign.name}
                </p>
                <p className="text-xs text-muted-foreground">
                  {getFileSize(selectedDesign)}
                </p>
              </div>
            </div>
            
            {/* Position Controls */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label className="text-xs text-muted-foreground mb-1 block">X Position</Label>
                <div className="relative">
                  <Input
                    type="number"
                    value={selectedDesign.x}
                    onChange={(e) => handlePositionChange('x', e.target.value)}
                    className="h-8 pr-8 text-sm"
                    data-testid="input-design-x"
                  />
                  <span className="absolute right-3 top-2 text-xs text-muted-foreground">mm</span>
                </div>
              </div>
              <div>
                <Label className="text-xs text-muted-foreground mb-1 block">Y Position</Label>
                <div className="relative">
                  <Input
                    type="number"
                    value={selectedDesign.y}
                    onChange={(e) => handlePositionChange('y', e.target.value)}
                    className="h-8 pr-8 text-sm"
                    data-testid="input-design-y"
                  />
                  <span className="absolute right-3 top-2 text-xs text-muted-foreground">mm</span>
                </div>
              </div>
            </div>
            
            {/* Size Controls */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label className="text-xs text-muted-foreground mb-1 block">Width</Label>
                <div className="relative">
                  <Input
                    type="number"
                    value={selectedDesign.width}
                    onChange={(e) => handleSizeChange('width', e.target.value)}
                    className="h-8 pr-8 text-sm"
                    data-testid="input-design-width"
                  />
                  <span className="absolute right-3 top-2 text-xs text-muted-foreground">mm</span>
                </div>
              </div>
              <div>
                <Label className="text-xs text-muted-foreground mb-1 block">Height</Label>
                <div className="relative">
                  <Input
                    type="number"
                    value={selectedDesign.height}
                    onChange={(e) => handleSizeChange('height', e.target.value)}
                    className="h-8 pr-8 text-sm"
                    data-testid="input-design-height"
                  />
                  <span className="absolute right-3 top-2 text-xs text-muted-foreground">mm</span>
                </div>
              </div>
            </div>
            
            {/* Rotation */}
            <div>
              <Label className="text-xs text-muted-foreground mb-1 block">Rotation</Label>
              <div className="flex gap-1">
                {[0, 90, 180, 270].map((rotation) => (
                  <Button
                    key={rotation}
                    variant={selectedDesign.rotation === rotation ? "default" : "outline"}
                    size="sm"
                    className="flex-1 h-7 text-xs"
                    onClick={() => handleRotation(rotation)}
                    data-testid={`button-design-rotation-${rotation}`}
                  >
                    {rotation}°
                  </Button>
                ))}
              </div>
            </div>
            
            {/* Copies */}
            <div>
              <Label className="text-xs text-muted-foreground mb-1 block">Copies</Label>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="icon"
                  className="w-8 h-8"
                  onClick={() => handleCopiesChange(-1)}
                  disabled={selectedDesign.copies <= 1}
                  data-testid="button-decrement-copies"
                >
                  <Minus className="w-3 h-3" />
                </Button>
                <Input
                  type="number"
                  min="1"
                  max="100"
                  value={selectedDesign.copies}
                  onChange={(e) => handleCopiesInput(e.target.value)}
                  className="flex-1 h-8 text-center text-sm"
                  data-testid="input-design-copies"
                />
                <Button
                  variant="outline"
                  size="icon"
                  className="w-8 h-8"
                  onClick={() => handleCopiesChange(1)}
                  disabled={selectedDesign.copies >= 100}
                  data-testid="button-increment-copies"
                >
                  <Plus className="w-3 h-3" />
                </Button>
              </div>
              
              {/* Quantity Efficiency Indicators */}
              <div className="mt-2 text-xs text-muted-foreground">
                <div className="flex justify-between">
                  <span>Placed Copies:</span>
                  <span data-testid="text-placed-copies">
                    {placedInstances.filter(p => p.designId === selectedDesign.id).length}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Cost per Copy:</span>
                  <span data-testid="text-cost-per-copy">
                    ${calculateCostPerCopy(selectedDesign, efficiencyMetrics, placedInstances).toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Total Value:</span>
                  <span data-testid="text-total-design-value">
                    ${calculateTotalDesignValue(selectedDesign, efficiencyMetrics, placedInstances).toFixed(2)}
                  </span>
                </div>
              </div>
            </div>
            
            {/* Design Management Controls */}
            <div>
              <Label className="text-xs text-muted-foreground mb-2 block">Design Management</Label>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1 h-8 text-xs"
                  onClick={() => onDesignDuplicate(selectedDesign.id)}
                  data-testid="button-duplicate-design"
                >
                  <Copy className="w-3 h-3 mr-1" />
                  Duplicate
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  className="flex-1 h-8 text-xs"
                  onClick={() => onDesignDelete(selectedDesign.id)}
                  data-testid="button-delete-design"
                >
                  <Trash2 className="w-3 h-3 mr-1" />
                  Delete
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <div className="text-center text-muted-foreground py-8">
            <Image className="w-12 h-12 mx-auto mb-2 opacity-50" />
            <p className="text-sm">No design selected</p>
          </div>
        )}
      </div>
      
      {/* Efficiency Metrics */}
      <div className="p-4 border-b border-border">
        <h3 className="text-sm font-medium mb-3 text-foreground">Material Efficiency</h3>
        
        {/* Efficiency Bar */}
        <div className="mb-4">
          <div className="flex justify-between text-xs text-muted-foreground mb-1">
            <span>Utilization</span>
            <span data-testid="text-utilization">{formatPercentage(efficiencyMetrics.utilization)}</span>
          </div>
          <div className="w-full bg-muted rounded-full h-2">
            <div 
              className="h-2 rounded-full bg-gradient-to-r from-success via-warning to-destructive"
              style={{ width: `${Math.min(100, efficiencyMetrics.utilization)}%` }}
            />
          </div>
        </div>
        
        {/* Metrics Grid */}
        <div className="grid grid-cols-2 gap-3 text-center">
          <div className="bg-muted rounded-lg p-3">
            <div className="text-lg font-semibold text-success" data-testid="text-used-area">
              {Math.round(efficiencyMetrics.usedArea)}
            </div>
            <div className="text-xs text-muted-foreground">Used mm²</div>
          </div>
          <div className="bg-muted rounded-lg p-3">
            <div className="text-lg font-semibold text-destructive" data-testid="text-waste-area">
              {Math.round(efficiencyMetrics.wasteArea)}
            </div>
            <div className="text-xs text-muted-foreground">Waste mm²</div>
          </div>
          <div className="bg-muted rounded-lg p-3">
            <div className="text-lg font-semibold text-primary" data-testid="text-design-count">
              {efficiencyMetrics.designCount}
            </div>
            <div className="text-xs text-muted-foreground">Designs</div>
          </div>
          <div className="bg-muted rounded-lg p-3">
            <div className="text-lg font-semibold text-secondary" data-testid="text-total-copies">
              {efficiencyMetrics.totalCopies}
            </div>
            <div className="text-xs text-muted-foreground">Total Copies</div>
          </div>
        </div>
      </div>
      
      {/* Comprehensive Cost Analysis */}
      <div className="p-4 border-b border-border">
        <h3 className="text-sm font-medium mb-3 text-foreground">Cost Analysis</h3>
        
        <div className="space-y-4">
          {/* Material Costs */}
          <div className="space-y-2">
            <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Material Costs</h4>
            <div className="bg-muted/50 rounded-lg p-3 space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">DTF Film:</span>
                <span className="text-sm font-medium" data-testid="text-film-cost">
                  {formatCurrency(efficiencyMetrics.costBreakdown?.filmCost || 0)}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Powder:</span>
                <span className="text-sm font-medium" data-testid="text-powder-cost">
                  {formatCurrency(efficiencyMetrics.costBreakdown?.powderCost || 0)}
                </span>
              </div>
              <Separator />
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium text-foreground">Material Total:</span>
                <span className="text-sm font-semibold" data-testid="text-material-subtotal">
                  {formatCurrency(efficiencyMetrics.costBreakdown?.materialCost || 0)}
                </span>
              </div>
            </div>
          </div>

          {/* Ink Costs */}
          <div className="space-y-2">
            <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Ink Costs</h4>
            <div className="bg-muted/50 rounded-lg p-3 space-y-2">
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Cyan:</span>
                  <span data-testid="text-cyan-cost">{formatCurrency(efficiencyMetrics.costBreakdown?.cyanInkCost || 0)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Magenta:</span>
                  <span data-testid="text-magenta-cost">{formatCurrency(efficiencyMetrics.costBreakdown?.magentaInkCost || 0)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Yellow:</span>
                  <span data-testid="text-yellow-cost">{formatCurrency(efficiencyMetrics.costBreakdown?.yellowInkCost || 0)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Black:</span>
                  <span data-testid="text-black-cost">{formatCurrency(efficiencyMetrics.costBreakdown?.blackInkCost || 0)}</span>
                </div>
              </div>
              <Separator />
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">White Base:</span>
                <span className="text-sm font-medium" data-testid="text-white-cost">
                  {formatCurrency(efficiencyMetrics.costBreakdown?.whiteInkCost || 0)}
                </span>
              </div>
              <Separator />
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium text-foreground">Ink Total:</span>
                <span className="text-sm font-semibold" data-testid="text-ink-total">
                  {formatCurrency(efficiencyMetrics.costBreakdown?.totalInkCost || 0)}
                </span>
              </div>
            </div>
          </div>

          {/* Production Costs */}
          <div className="space-y-2">
            <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Production Costs</h4>
            <div className="bg-muted/50 rounded-lg p-3 space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Setup:</span>
                <span className="text-sm font-medium" data-testid="text-setup-cost">
                  {formatCurrency(efficiencyMetrics.costBreakdown?.setupCost || 0)}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Processing:</span>
                <span className="text-sm font-medium" data-testid="text-processing-cost">
                  {formatCurrency(efficiencyMetrics.costBreakdown?.processingCost || 0)}
                </span>
              </div>
              <Separator />
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium text-foreground">Production Total:</span>
                <span className="text-sm font-semibold" data-testid="text-production-total">
                  {formatCurrency(efficiencyMetrics.costBreakdown?.productionCost || 0)}
                </span>
              </div>
            </div>
          </div>

          {/* Total Cost & Waste */}
          <div className="space-y-2">
            <Separator />
            <div className="flex justify-between items-center">
              <span className="text-base font-medium text-foreground">Total Cost:</span>
              <span className="text-lg font-bold text-foreground" data-testid="text-total-cost">
                {formatCurrency(efficiencyMetrics.totalCost)}
              </span>
            </div>
            
            {efficiencyMetrics.costBreakdown?.totalWasteCost > 0 && (
              <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-3">
                <div className="flex items-center gap-2 mb-2">
                  <AlertTriangle className="w-4 h-4 text-destructive" />
                  <span className="text-sm font-medium text-destructive">Material Waste</span>
                </div>
                <div className="text-sm text-destructive" data-testid="text-waste-cost">
                  {formatCurrency(efficiencyMetrics.costBreakdown.totalWasteCost)} in waste costs
                </div>
              </div>
            )}
            
            {efficiencyMetrics.savings > 0 && (
              <div className="bg-success/10 border border-success/20 rounded-lg p-3">
                <div className="flex items-center gap-2 mb-1">
                  <PiggyBank className="w-4 h-4 text-success" />
                  <span className="text-sm font-medium text-success">Savings vs Manual</span>
                </div>
                <div className="text-lg font-semibold text-success" data-testid="text-savings">
                  {formatCurrency(efficiencyMetrics.savings)} 
                  ({formatPercentage(efficiencyMetrics.savings / (efficiencyMetrics.totalCost + efficiencyMetrics.savings) * 100)})
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
      
      {/* DTF-Specific Metrics */}
      {(efficiencyMetrics.linearMetersUsed !== undefined || 
        efficiencyMetrics.grainAlignmentScore !== undefined ||
        efficiencyMetrics.adjacencyScore !== undefined ||
        efficiencyMetrics.cutComplexityScore !== undefined) && (
        <div className="p-4 border-b border-border">
          <h3 className="text-sm font-medium mb-3 text-foreground">DTF Optimization Metrics</h3>
          
          <div className="space-y-4">
            {/* Roll Mode Metrics */}
            {efficiencyMetrics.linearMetersUsed !== undefined && (
              <div className="space-y-2">
                <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Roll Utilization</h4>
                <div className="bg-muted/50 rounded-lg p-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <BarChart3 className="w-4 h-4 text-primary" />
                      <span className="text-sm font-medium text-foreground">Linear Meters Used:</span>
                    </div>
                    <span className="text-lg font-semibold text-primary" data-testid="text-linear-meters">
                      {efficiencyMetrics.linearMetersUsed.toFixed(2)}m
                    </span>
                  </div>
                </div>
              </div>
            )}
            
            {/* Production Optimization Scores */}
            <div className="space-y-2">
              <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Production Scores</h4>
              <div className="grid grid-cols-2 gap-3">
                {/* Grain Alignment */}
                <div className="bg-muted/50 rounded-lg p-3 text-center">
                  <div className="flex items-center justify-center gap-1 mb-1">
                    <Target className="w-3 h-3 text-blue-500" />
                    <span className="text-xs text-muted-foreground">Grain Alignment</span>
                  </div>
                  <div className="text-lg font-semibold text-blue-500" data-testid="text-grain-alignment-score">
                    {Math.round(efficiencyMetrics.grainAlignmentScore)}%
                  </div>
                </div>
                
                {/* Adjacency Optimization */}
                <div className="bg-muted/50 rounded-lg p-3 text-center">
                  <div className="flex items-center justify-center gap-1 mb-1">
                    <TrendingUp className="w-3 h-3 text-green-500" />
                    <span className="text-xs text-muted-foreground">Adjacency</span>
                  </div>
                  <div className="text-lg font-semibold text-green-500" data-testid="text-adjacency-score">
                    {Math.round(efficiencyMetrics.adjacencyScore)}%
                  </div>
                </div>
                
                {/* Cut Complexity */}
                <div className="bg-muted/50 rounded-lg p-3 text-center">
                  <div className="flex items-center justify-center gap-1 mb-1">
                    <Scissors className="w-3 h-3 text-orange-500" />
                    <span className="text-xs text-muted-foreground">Cut Simplicity</span>
                  </div>
                  <div className="text-lg font-semibold text-orange-500" data-testid="text-cut-complexity-score">
                    {Math.round(efficiencyMetrics.cutComplexityScore)}%
                  </div>
                </div>
                
                {/* Production Batch Score */}
                <div className="bg-muted/50 rounded-lg p-3 text-center">
                  <div className="flex items-center justify-center gap-1 mb-1">
                    <Activity className="w-3 h-3 text-purple-500" />
                    <span className="text-xs text-muted-foreground">Batch Score</span>
                  </div>
                  <div className="text-lg font-semibold text-purple-500" data-testid="text-batch-score">
                    {Math.round(efficiencyMetrics.productionBatchScore)}%
                  </div>
                </div>
              </div>
            </div>
            
            {/* Production Time Estimate */}
            {efficiencyMetrics.estimatedCutTime > 0 && (
              <div className="space-y-2">
                <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Production Time</h4>
                <div className="bg-muted/50 rounded-lg p-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-amber-500" />
                      <span className="text-sm font-medium text-foreground">Estimated Cut Time:</span>
                    </div>
                    <span className="text-lg font-semibold text-amber-500" data-testid="text-estimated-cut-time">
                      {efficiencyMetrics.estimatedCutTime.toFixed(1)} min
                    </span>
                  </div>
                </div>
              </div>
            )}
            
            {/* Performance Indicators */}
            <div className="bg-gradient-to-r from-blue-50 to-green-50 dark:from-blue-950/30 dark:to-green-950/30 rounded-lg p-3 border border-blue-200 dark:border-blue-800">
              <div className="flex items-center gap-2 mb-2">
                <Activity className="w-4 h-4 text-blue-600" />
                <span className="text-sm font-medium text-blue-600">DTF Optimization Summary</span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Overall Score:</span>
                  <span className="font-medium" data-testid="text-overall-dtf-score">
                    {Math.round((efficiencyMetrics.grainAlignmentScore + efficiencyMetrics.adjacencyScore + efficiencyMetrics.cutComplexityScore + efficiencyMetrics.productionBatchScore) / 4)}%
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Mode:</span>
                  <span className="font-medium">
                    {efficiencyMetrics.linearMetersUsed !== undefined ? "Roll" : "Sheet"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      
      {/* Warnings Summary */}
      {warningsSummary && warningsSummary.totalViolations > 0 && (
        <div className="p-4 border-b border-border">
          <h3 className="text-sm font-medium mb-3 text-foreground">Layout Warnings</h3>
          
          {/* Warning Statistics */}
          <div className="grid grid-cols-3 gap-2 mb-4">
            {warningsSummary.boundaryViolations > 0 && (
              <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-2 text-center">
                <div className="flex items-center justify-center gap-1 mb-1">
                  <AlertOctagon className="w-3 h-3 text-destructive" />
                  <span className="text-xs font-medium text-destructive">Boundary</span>
                </div>
                <div className="text-sm font-semibold text-destructive" data-testid="text-boundary-violations">
                  {warningsSummary.boundaryViolations}
                </div>
              </div>
            )}
            
            {warningsSummary.overlapViolations > 0 && (
              <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-2 text-center">
                <div className="flex items-center justify-center gap-1 mb-1">
                  <AlertCircle className="w-3 h-3 text-destructive" />
                  <span className="text-xs font-medium text-destructive">Overlap</span>
                </div>
                <div className="text-sm font-semibold text-destructive" data-testid="text-overlap-violations">
                  {warningsSummary.overlapViolations}
                </div>
              </div>
            )}
            
            {warningsSummary.spacingViolations > 0 && (
              <div className="bg-warning/10 border border-warning/20 rounded-lg p-2 text-center">
                <div className="flex items-center justify-center gap-1 mb-1">
                  <AlertTriangle className="w-3 h-3 text-warning" />
                  <span className="text-xs font-medium text-warning">Spacing</span>
                </div>
                <div className="text-sm font-semibold text-warning" data-testid="text-spacing-violations">
                  {warningsSummary.spacingViolations}
                </div>
              </div>
            )}
          </div>
          
          {/* Warning Details */}
          <div className="space-y-2 max-h-32 overflow-y-auto" data-testid="warnings-list">
            {warningsSummary.violations.slice(0, 5).map((violation, index) => (
              <div 
                key={`${violation.designId}-${violation.type}-${index}`}
                className={`flex items-start gap-2 p-2 rounded-lg text-xs ${
                  violation.severity === 'error' 
                    ? 'bg-destructive/5 border border-destructive/10' 
                    : 'bg-warning/5 border border-warning/10'
                }`}
                data-testid={`warning-item-${violation.type}`}
              >
                {violation.type === 'boundary' && <AlertOctagon className="w-3 h-3 text-destructive mt-0.5 flex-shrink-0" />}
                {violation.type === 'overlap' && <AlertCircle className="w-3 h-3 text-destructive mt-0.5 flex-shrink-0" />}
                {violation.type === 'spacing' && <AlertTriangle className="w-3 h-3 text-warning mt-0.5 flex-shrink-0" />}
                <span className={`flex-1 ${
                  violation.severity === 'error' ? 'text-destructive' : 'text-warning'
                }`}>
                  {violation.message}
                </span>
              </div>
            ))}
            
            {warningsSummary.violations.length > 5 && (
              <div className="text-center text-xs text-muted-foreground py-1">
                +{warningsSummary.violations.length - 5} more warnings
              </div>
            )}
          </div>
        </div>
      )}
      
      {/* No Warnings State */}
      {warningsSummary && warningsSummary.totalViolations === 0 && (
        <div className="p-4 border-b border-border">
          <div className="flex items-center gap-2 text-success">
            <div className="w-2 h-2 bg-success rounded-full"></div>
            <span className="text-sm font-medium">No layout conflicts detected</span>
          </div>
        </div>
      )}
      
      {/* Algorithm Status */}
      <div className="p-4 flex-1">
        <h3 className="text-sm font-medium mb-3 text-foreground">Optimization Status</h3>
        
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-2 h-2 bg-success rounded-full animate-pulse"></div>
            <span className="text-sm text-muted-foreground">Ready for optimization</span>
          </div>
          
          <div className="bg-muted rounded-lg p-3">
            <div className="text-xs text-muted-foreground mb-1">Algorithm</div>
            <div className="text-sm font-medium text-foreground">Bottom-Left Fill</div>
          </div>
          
          {/* Quick Actions */}
          <div className="space-y-2 pt-2">
            <Button 
              className="w-full" 
              variant="default"
              data-testid="button-reoptimize"
            >
              <RotateCw className="w-4 h-4 mr-2" />
              Re-optimize
            </Button>
            <Button 
              className="w-full" 
              variant="outline"
              data-testid="button-clear-canvas"
            >
              <Trash2 className="w-4 h-4 mr-2" />
              Clear Canvas
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

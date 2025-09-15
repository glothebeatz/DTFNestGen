import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Wand2, BarChart3 } from "lucide-react";
import type { CanvasSettings } from "@/types/dtf";

interface CanvasControlsProps {
  settings: CanvasSettings;
  onChange: (updates: Partial<CanvasSettings>) => void;
  onAutoNest: () => void;
  onCompareAlgorithms?: () => void;
}

const PRESET_SIZES = {
  "custom": { width: 0, height: 0, label: "Custom" },
  "a4": { width: 210, height: 297, label: "A4 (210×297mm)" },
  "a3": { width: 297, height: 420, label: "A3 (297×420mm)" },
  "24x36": { width: 609.6, height: 914.4, label: '24"×36"' },
  "12x18": { width: 304.8, height: 457.2, label: '12"×18"' }
};

const ALGORITHMS = [
  { value: "bottom-left", label: "Bottom-Left Fill" },
  { value: "best-fit", label: "Best Fit Decreasing" },
  { value: "first-fit", label: "First Fit Decreasing" }
];

export default function CanvasControls({ settings, onChange, onAutoNest, onCompareAlgorithms }: CanvasControlsProps) {
  const handleUnitToggle = () => {
    const newUnit = settings.unit === "mm" ? "in" : "mm";
    const conversionFactor = newUnit === "in" ? 1 / 25.4 : 25.4;
    
    onChange({
      unit: newUnit,
      width: Math.round(settings.width * conversionFactor * 100) / 100,
      height: Math.round(settings.height * conversionFactor * 100) / 100
    });
  };

  const handlePresetChange = (preset: string) => {
    if (preset === "custom") return;
    
    const size = PRESET_SIZES[preset as keyof typeof PRESET_SIZES];
    if (size) {
      // Preset sizes are stored in mm, convert to current unit if needed
      const width = settings.unit === "in" ? Math.round(size.width / 25.4 * 100) / 100 : size.width;
      const height = settings.unit === "in" ? Math.round(size.height / 25.4 * 100) / 100 : size.height;
      
      onChange({ 
        width, 
        height 
      });
    }
  };

  const handleDimensionChange = (dimension: 'width' | 'height', value: string) => {
    const numValue = parseFloat(value);
    if (!isNaN(numValue) && numValue > 0) {
      onChange({ [dimension]: numValue });
    }
  };

  const handleSpacingChange = (value: string) => {
    const numValue = parseFloat(value);
    if (!isNaN(numValue) && numValue >= 0 && numValue <= 10) {
      onChange({ spacing: numValue });
    }
  };

  const handleMaterialCostChange = (value: string) => {
    const numValue = parseFloat(value);
    if (!isNaN(numValue) && numValue >= 0) {
      onChange({ materialCostPerCm2: numValue });
    }
  };

  const handleAlgorithmChange = (algorithm: string) => {
    onChange({ algorithm: algorithm as "bottom-left" | "best-fit" | "first-fit" });
  };

  const handleRotationToggle = (rotation: number) => {
    const currentAngles = settings.rotationAngles;
    const hasRotation = currentAngles.includes(rotation);
    
    if (hasRotation) {
      // Remove rotation if it exists (but keep at least one)
      if (currentAngles.length > 1) {
        onChange({ rotationAngles: currentAngles.filter(angle => angle !== rotation) });
      }
    } else {
      // Add rotation if it doesn't exist
      onChange({ rotationAngles: [...currentAngles, rotation].sort() });
    }
  };

  return (
    <div className="border-b border-border">
      {/* Canvas Settings */}
      <div className="p-4 border-b border-border">
        <h3 className="text-sm font-medium mb-3 text-foreground">Canvas Settings</h3>
        
        {/* Units Toggle */}
        <div className="flex bg-muted rounded-md p-1 mb-3">
          <Button
            variant={settings.unit === "mm" ? "default" : "ghost"}
            size="sm"
            className="flex-1 h-8 text-xs"
            onClick={() => settings.unit !== "mm" && handleUnitToggle()}
            data-testid="button-unit-mm"
          >
            mm
          </Button>
          <Button
            variant={settings.unit === "in" ? "default" : "ghost"}
            size="sm"
            className="flex-1 h-8 text-xs"
            onClick={() => settings.unit !== "in" && handleUnitToggle()}
            data-testid="button-unit-in"
          >
            in
          </Button>
        </div>
        
        {/* Preset Sizes */}
        <div className="mb-3">
          <Label className="text-xs text-muted-foreground mb-1 block">Presets</Label>
          <Select onValueChange={handlePresetChange} data-testid="select-preset">
            <SelectTrigger className="w-full h-8 text-sm">
              <SelectValue placeholder="Custom" />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(PRESET_SIZES).map(([key, size]) => (
                <SelectItem key={key} value={key}>
                  {size.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        
        {/* Canvas Dimensions */}
        <div className="grid grid-cols-2 gap-2 mb-3">
          <div>
            <Label className="text-xs text-muted-foreground mb-1 block">Width</Label>
            <div className="relative">
              <Input
                type="number"
                value={settings.width}
                onChange={(e) => handleDimensionChange('width', e.target.value)}
                className="h-8 pr-8 text-sm"
                data-testid="input-canvas-width"
              />
              <span className="absolute right-3 top-2 text-xs text-muted-foreground">
                {settings.unit}
              </span>
            </div>
          </div>
          <div>
            <Label className="text-xs text-muted-foreground mb-1 block">Height</Label>
            <div className="relative">
              <Input
                type="number"
                value={settings.height}
                onChange={(e) => handleDimensionChange('height', e.target.value)}
                className="h-8 pr-8 text-sm"
                data-testid="input-canvas-height"
              />
              <span className="absolute right-3 top-2 text-xs text-muted-foreground">
                {settings.unit}
              </span>
            </div>
          </div>
        </div>
        
        {/* Business Cost Configuration */}
        <div className="space-y-3">
          <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Business Pricing</h4>
          
          {/* DTF Film Cost */}
          <div>
            <Label className="text-xs text-muted-foreground mb-1 block">DTF Film Cost</Label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <span className="absolute left-3 top-2 text-xs text-muted-foreground">$</span>
                <Input
                  type="number"
                  step="0.01"
                  value={settings.materialCosts.filmCostPerM2}
                  onChange={(e) => onChange({ 
                    materialCosts: { 
                      ...settings.materialCosts, 
                      filmCostPerM2: parseFloat(e.target.value) || 0 
                    } 
                  })}
                  className="h-8 pl-6 text-sm"
                  data-testid="input-film-cost"
                />
              </div>
              <Select 
                value={settings.materialCosts.filmUnit} 
                onValueChange={(value) => onChange({ 
                  materialCosts: { 
                    ...settings.materialCosts, 
                    filmUnit: value as "m2" | "ft2" 
                  } 
                })}
              >
                <SelectTrigger className="w-16 h-8 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="m2">m²</SelectItem>
                  <SelectItem value="ft2">ft²</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Ink Costs */}
          <div>
            <Label className="text-xs text-muted-foreground mb-2 block">Ink Costs (per ml)</Label>
            <div className="grid grid-cols-2 gap-2">
              <div className="relative">
                <span className="absolute left-2 top-1.5 text-xs text-muted-foreground">C</span>
                <Input
                  type="number"
                  step="0.01"
                  value={settings.materialCosts.cyanInkCost}
                  onChange={(e) => onChange({ 
                    materialCosts: { 
                      ...settings.materialCosts, 
                      cyanInkCost: parseFloat(e.target.value) || 0 
                    } 
                  })}
                  className="h-7 pl-6 text-xs"
                  data-testid="input-cyan-cost"
                />
              </div>
              <div className="relative">
                <span className="absolute left-2 top-1.5 text-xs text-muted-foreground">M</span>
                <Input
                  type="number"
                  step="0.01"
                  value={settings.materialCosts.magentaInkCost}
                  onChange={(e) => onChange({ 
                    materialCosts: { 
                      ...settings.materialCosts, 
                      magentaInkCost: parseFloat(e.target.value) || 0 
                    } 
                  })}
                  className="h-7 pl-6 text-xs"
                  data-testid="input-magenta-cost"
                />
              </div>
              <div className="relative">
                <span className="absolute left-2 top-1.5 text-xs text-muted-foreground">Y</span>
                <Input
                  type="number"
                  step="0.01"
                  value={settings.materialCosts.yellowInkCost}
                  onChange={(e) => onChange({ 
                    materialCosts: { 
                      ...settings.materialCosts, 
                      yellowInkCost: parseFloat(e.target.value) || 0 
                    } 
                  })}
                  className="h-7 pl-6 text-xs"
                  data-testid="input-yellow-cost"
                />
              </div>
              <div className="relative">
                <span className="absolute left-2 top-1.5 text-xs text-muted-foreground">K</span>
                <Input
                  type="number"
                  step="0.01"
                  value={settings.materialCosts.blackInkCost}
                  onChange={(e) => onChange({ 
                    materialCosts: { 
                      ...settings.materialCosts, 
                      blackInkCost: parseFloat(e.target.value) || 0 
                    } 
                  })}
                  className="h-7 pl-6 text-xs"
                  data-testid="input-black-cost"
                />
              </div>
            </div>
            <div className="mt-2">
              <div className="relative">
                <span className="absolute left-3 top-2 text-xs text-muted-foreground">W</span>
                <Input
                  type="number"
                  step="0.01"
                  value={settings.materialCosts.whiteInkCost}
                  onChange={(e) => onChange({ 
                    materialCosts: { 
                      ...settings.materialCosts, 
                      whiteInkCost: parseFloat(e.target.value) || 0 
                    } 
                  })}
                  className="h-8 pl-6 text-sm"
                  placeholder="White ink cost"
                  data-testid="input-white-cost"
                />
              </div>
            </div>
          </div>

          {/* Powder & Labor Costs */}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label className="text-xs text-muted-foreground mb-1 block">Powder $/kg</Label>
              <div className="relative">
                <span className="absolute left-2 top-1.5 text-xs text-muted-foreground">$</span>
                <Input
                  type="number"
                  step="0.01"
                  value={settings.materialCosts.powderCostPerKg}
                  onChange={(e) => onChange({ 
                    materialCosts: { 
                      ...settings.materialCosts, 
                      powderCostPerKg: parseFloat(e.target.value) || 0 
                    } 
                  })}
                  className="h-7 pl-6 text-xs"
                  data-testid="input-powder-cost"
                />
              </div>
            </div>
            <div>
              <Label className="text-xs text-muted-foreground mb-1 block">Setup $/job</Label>
              <div className="relative">
                <span className="absolute left-2 top-1.5 text-xs text-muted-foreground">$</span>
                <Input
                  type="number"
                  step="0.01"
                  value={settings.materialCosts.setupCostPerJob}
                  onChange={(e) => onChange({ 
                    materialCosts: { 
                      ...settings.materialCosts, 
                      setupCostPerJob: parseFloat(e.target.value) || 0 
                    } 
                  })}
                  className="h-7 pl-6 text-xs"
                  data-testid="input-setup-cost"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label className="text-xs text-muted-foreground mb-1 block">Labor $/hr</Label>
              <div className="relative">
                <span className="absolute left-2 top-1.5 text-xs text-muted-foreground">$</span>
                <Input
                  type="number"
                  step="0.01"
                  value={settings.materialCosts.processingCostPerHour}
                  onChange={(e) => onChange({ 
                    materialCosts: { 
                      ...settings.materialCosts, 
                      processingCostPerHour: parseFloat(e.target.value) || 0 
                    } 
                  })}
                  className="h-7 pl-6 text-xs"
                  data-testid="input-processing-cost"
                />
              </div>
            </div>
            <div>
              <Label className="text-xs text-muted-foreground mb-1 block">Time min/m²</Label>
              <Input
                type="number"
                step="0.1"
                value={settings.materialCosts.estimatedProcessingTimePerM2}
                onChange={(e) => onChange({ 
                  materialCosts: { 
                    ...settings.materialCosts, 
                    estimatedProcessingTimePerM2: parseFloat(e.target.value) || 0 
                  } 
                })}
                className="h-7 text-xs"
                data-testid="input-processing-time"
              />
            </div>
          </div>
        </div>
      </div>
      
      {/* Quantity Management */}
      <div className="p-4 border-b border-border">
        <h3 className="text-sm font-medium mb-3 text-foreground">Quantity Management</h3>
        
        {/* Distribution Strategy */}
        <div className="space-y-3">
          <div>
            <Label className="text-xs text-muted-foreground mb-1 block">Distribution Strategy</Label>
            <Select 
              value={settings.quantitySettings.distributionStrategy} 
              onValueChange={(value) => onChange({ 
                quantitySettings: { 
                  ...settings.quantitySettings, 
                  distributionStrategy: value as any 
                } 
              })}
              data-testid="select-distribution-strategy"
            >
              <SelectTrigger className="w-full h-8 text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="sequential">Sequential - Place copies one by one</SelectItem>
                <SelectItem value="clustered">Clustered - Group copies together</SelectItem>
                <SelectItem value="distributed">Distributed - Spread copies evenly</SelectItem>
                <SelectItem value="mixed">Mixed - Smart combination strategy</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label className="text-xs text-muted-foreground mb-1 block">Max Cluster Size</Label>
              <Input
                type="number"
                min="2"
                max="25"
                value={settings.quantitySettings.maxCopiesPerCluster}
                onChange={(e) => onChange({ 
                  quantitySettings: { 
                    ...settings.quantitySettings, 
                    maxCopiesPerCluster: parseInt(e.target.value) || 4 
                  } 
                })}
                className="h-7 text-xs"
                data-testid="input-max-cluster-size"
              />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground mb-1 block">Copy Spacing</Label>
              <Input
                type="number"
                min="0"
                max="10"
                step="0.5"
                value={settings.quantitySettings.minSpacingBetweenCopies}
                onChange={(e) => onChange({ 
                  quantitySettings: { 
                    ...settings.quantitySettings, 
                    minSpacingBetweenCopies: parseFloat(e.target.value) || 1 
                  } 
                })}
                className="h-7 text-xs"
                data-testid="input-copy-spacing"
              />
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <input
              type="checkbox"
              id="prioritize-quantities"
              checked={settings.quantitySettings.prioritizeDesignsByQuantity}
              onChange={(e) => onChange({ 
                quantitySettings: { 
                  ...settings.quantitySettings, 
                  prioritizeDesignsByQuantity: e.target.checked 
                } 
              })}
              className="w-3 h-3"
              data-testid="checkbox-prioritize-quantities"
            />
            <Label htmlFor="prioritize-quantities" className="text-xs text-muted-foreground">
              Prioritize high-quantity designs
            </Label>
          </div>
        </div>
      </div>

      {/* Nesting Controls */}
      <div className="p-4">
        <h3 className="text-sm font-medium mb-3 text-foreground">Nesting Options</h3>
        
        {/* Algorithm Selection */}
        <div className="mb-3">
          <Label className="text-xs text-muted-foreground mb-1 block">Algorithm</Label>
          <Select value={settings.algorithm} onValueChange={handleAlgorithmChange} data-testid="select-algorithm">
            <SelectTrigger className="w-full h-8 text-sm">
              <SelectValue placeholder="Bottom-Left Fill" />
            </SelectTrigger>
            <SelectContent>
              {ALGORITHMS.map((algorithm) => (
                <SelectItem key={algorithm.value} value={algorithm.value}>
                  {algorithm.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        
        {/* Spacing Control */}
        <div className="mb-3">
          <Label className="text-xs text-muted-foreground mb-1 block">Spacing</Label>
          <div className="relative">
            <Input
              type="number"
              min="0"
              max="10"
              step="0.1"
              value={settings.spacing}
              onChange={(e) => handleSpacingChange(e.target.value)}
              className="h-8 pr-8 text-sm"
              data-testid="input-spacing"
            />
            <span className="absolute right-3 top-2 text-xs text-muted-foreground">mm</span>
          </div>
        </div>
        
        {/* Rotation Options */}
        <div className="mb-4">
          <Label className="text-xs text-muted-foreground mb-2 block">Rotation</Label>
          <div className="flex gap-1">
            {[0, 90, 180, 270].map((rotation) => (
              <Button
                key={rotation}
                variant={settings.rotationAngles.includes(rotation) ? "default" : "outline"}
                size="sm"
                className="flex-1 h-7 text-xs"
                onClick={() => handleRotationToggle(rotation)}
                data-testid={`button-rotation-${rotation}`}
              >
                {rotation}°
              </Button>
            ))}
          </div>
        </div>
        
        {/* Auto Nest Buttons */}
        <div className="space-y-2">
          <Button 
            className="w-full bg-secondary hover:bg-secondary/90 text-secondary-foreground"
            onClick={onAutoNest}
            data-testid="button-auto-nest"
          >
            <Wand2 className="w-4 h-4 mr-2" />
            Auto Nest ({ALGORITHMS.find(a => a.value === settings.algorithm)?.label})
          </Button>
          
          <Button 
            variant="outline"
            className="w-full"
            onClick={onCompareAlgorithms || (() => {})}
            data-testid="button-compare-algorithms"
          >
            <BarChart3 className="w-4 h-4 mr-2" />
            Compare All Algorithms
          </Button>
        </div>
      </div>
    </div>
  );
}

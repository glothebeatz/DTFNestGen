import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import Canvas from "@/components/Canvas";
import DesignLibrary from "@/components/DesignLibrary";
import CanvasControls from "@/components/CanvasControls";
import PropertiesPanel from "@/components/PropertiesPanel";
import AlgorithmComparisonDisplay from "@/components/AlgorithmComparison";
import { Button } from "@/components/ui/button";
import { Moon, Sun, Plus, Save } from "lucide-react";
import type { Project, Design } from "@shared/schema";
import type { CanvasSettings, DesignPlacement, EfficiencyMetrics, WarningsSummary, AlgorithmComparison, AlgorithmResult } from "@/types/dtf";
import { bottomLeftFill, bestFitDecreasing, firstFitDecreasing } from "@/algorithms/nestingAlgorithms";
import { calculateEfficiency } from "@/algorithms/geometryUtils";

export default function DTFNesting() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  // Theme state
  const [isDark, setIsDark] = useState(true);
  
  // Canvas state
  const [canvasSettings, setCanvasSettings] = useState<CanvasSettings>({
    width: 210,
    height: 297,
    unit: "mm",
    materialCostPerCm2: 0.05, // Legacy field
    materialCosts: {
      // DTF Film pricing
      filmCostPerM2: 50.0, // $50 per square meter
      filmUnit: "m2",
      
      // Ink costs (per milliliter)
      cyanInkCost: 0.08,
      magentaInkCost: 0.08,
      yellowInkCost: 0.08,
      blackInkCost: 0.08,
      whiteInkCost: 0.12, // White ink typically costs more
      
      // Ink consumption rate (realistic for DTF printing)
      inkMlPerCm2At100: 0.0015, // 0.0015ml per cm² at 100% coverage
      
      // Powder cost
      powderCostPerKg: 25.0, // $25 per kg for hot melt adhesive
      
      // Labor costs
      setupCostPerJob: 5.0, // $5 fixed setup cost per job
      processingCostPerHour: 30.0, // $30 per hour for processing
      estimatedProcessingTimePerM2: 2.0, // 2 minutes per square meter
    },
    spacing: 2,
    zoom: 100,
    algorithm: "bottom-left",
    allowRotation: true,
    rotationAngles: [0, 90]
  });

  // Current project state
  const [currentProject, setCurrentProject] = useState<Project | null>(null);
  const [selectedDesignId, setSelectedDesignId] = useState<string | null>(null);
  
  // Track placed instances separately from designs
  const [placedInstances, setPlacedInstances] = useState<DesignPlacement[]>([]);

  // Efficiency metrics state
  const [efficiencyMetrics, setEfficiencyMetrics] = useState<EfficiencyMetrics>({
    utilization: 0,
    usedArea: 0,
    wasteArea: 0,
    designCount: 0,
    totalCopies: 0,
    materialCost: 0,
    wasteCost: 0,
    totalCost: 0,
    savings: 0,
    costBreakdown: {
      filmCost: 0,
      cyanInkCost: 0,
      magentaInkCost: 0,
      yellowInkCost: 0,
      blackInkCost: 0,
      whiteInkCost: 0,
      totalInkCost: 0,
      powderCost: 0,
      setupCost: 0,
      processingCost: 0,
      materialCost: 0,
      productionCost: 0,
      totalCost: 0,
      wasteFilmCost: 0,
      wastePowderCost: 0,
      totalWasteCost: 0
    },
    inkCoverage: {
      cyan: 0,
      magenta: 0,
      yellow: 0,
      black: 0,
      white: 0
    }
  });

  // Warnings state
  const [warningsSummary, setWarningsSummary] = useState<WarningsSummary>({
    boundaryViolations: 0,
    overlapViolations: 0,
    spacingViolations: 0,
    totalViolations: 0,
    violations: []
  });

  // Algorithm comparison state
  const [algorithmComparison, setAlgorithmComparison] = useState<AlgorithmComparison | null>(null);
  const [isComparingAlgorithms, setIsComparingAlgorithms] = useState(false);

  // Theme effect
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
  }, [isDark]);

  // Create default project on mount
  const createProjectMutation = useMutation({
    mutationFn: async (projectData: any) => {
      const res = await apiRequest("POST", "/api/projects", projectData);
      return res.json();
    },
    onSuccess: (project) => {
      setCurrentProject(project);
      queryClient.invalidateQueries({ queryKey: ["/api/projects"] });
    }
  });

  useEffect(() => {
    if (!currentProject) {
      createProjectMutation.mutate({
        name: "New DTF Project",
        canvasWidth: canvasSettings.width,
        canvasHeight: canvasSettings.height,
        unit: canvasSettings.unit,
        materialCostPerCm2: canvasSettings.materialCostPerCm2
      });
    }
  }, []);

  // Fetch designs for current project
  const { data: designs = [], isLoading: designsLoading } = useQuery<Design[]>({
    queryKey: ["/api/projects", currentProject?.id, "designs"],
    enabled: !!currentProject?.id,
  });

  const handleNewProject = () => {
    createProjectMutation.mutate({
      name: "New DTF Project",
      canvasWidth: canvasSettings.width,
      canvasHeight: canvasSettings.height,
      unit: canvasSettings.unit,
      materialCostPerCm2: canvasSettings.materialCostPerCm2
    });
  };

  const handleCanvasSettingsChange = (updates: Partial<CanvasSettings>) => {
    setCanvasSettings(prev => ({ ...prev, ...updates }));
  };

  const handleDesignPlacementChange = (designId: string, placement: Partial<DesignPlacement>) => {
    if (!currentProject?.id) return;
    
    // Update placed instances if they exist
    setPlacedInstances(prev => 
      prev.map(instance => 
        instance.designId === designId 
          ? { ...instance, ...placement }
          : instance
      )
    );
    
    // Also update the design in the query cache for designs without instances
    queryClient.setQueryData(['/api/projects', currentProject.id, 'designs'], (oldDesigns: Design[] = []) => {
      return oldDesigns.map(design => 
        design.id === designId 
          ? { ...design, ...placement }
          : design
      );
    });
  };

  const handleAutoNest = () => {
    if (!currentProject?.id || designs.length === 0) return;
    
    // Select algorithm based on settings
    let algorithmFn;
    switch (canvasSettings.algorithm) {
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

    // Run the nesting algorithm
    const placements = algorithmFn(
      designs, 
      canvasSettings.width, 
      canvasSettings.height, 
      canvasSettings.spacing,
      canvasSettings.rotationAngles
    );

    // Store all placements as placed instances
    setPlacedInstances(placements);

    toast({
      title: "Auto Nest Complete",
      description: `Placed ${placements.length} design instances using ${canvasSettings.algorithm} algorithm.`,
    });
  };

  const handleCompareAlgorithms = () => {
    if (!currentProject?.id || designs.length === 0) {
      toast({
        title: "No Designs to Compare",
        description: "Please add some designs before comparing algorithms.",
        variant: "destructive"
      });
      return;
    }

    setIsComparingAlgorithms(true);

    // Define all algorithms to test
    const algorithms = [
      { value: "bottom-left" as const, name: "Bottom-Left Fill", fn: bottomLeftFill },
      { value: "best-fit" as const, name: "Best Fit Decreasing", fn: bestFitDecreasing },
      { value: "first-fit" as const, name: "First Fit Decreasing", fn: firstFitDecreasing }
    ];

    const results: AlgorithmResult[] = [];

    // Run each algorithm and collect results
    algorithms.forEach(({ value, name, fn }) => {
      const startTime = performance.now();
      
      const placements = fn(
        designs,
        canvasSettings.width,
        canvasSettings.height,
        canvasSettings.spacing,
        canvasSettings.rotationAngles
      );

      const endTime = performance.now();
      const executionTime = endTime - startTime;

      // Create a list of designs that correspond to actual placements for efficiency calculation
      const placedDesigns = placements.map(placement => {
        const originalDesign = designs.find(d => d.id === placement.designId);
        return originalDesign ? {
          ...originalDesign,
          copies: 1, // Each placement represents one copy
          width: placement.width,
          height: placement.height
        } : null;
      }).filter(Boolean) as Design[];

      // Calculate comprehensive efficiency metrics using the new system
      const efficiency = calculateEfficiency(placedDesigns, canvasSettings);

      // Mock warnings for now (proper calculation would be complex)
      const warnings: WarningsSummary = {
        boundaryViolations: 0,
        overlapViolations: 0,
        spacingViolations: 0,
        totalViolations: 0,
        violations: []
      };

      results.push({
        algorithm: value,
        algorithmName: name,
        placements,
        efficiency,
        executionTime,
        warnings
      });
    });

    // Find the best results
    const bestByUtilization = results.reduce((best, current) => 
      current.efficiency.utilization > best.efficiency.utilization ? current : best
    );

    const bestByEfficiency = results.reduce((best, current) => 
      current.efficiency.savings > best.efficiency.savings ? current : best
    );

    const fastest = results.reduce((best, current) => 
      current.executionTime < best.executionTime ? current : best
    );

    const comparison: AlgorithmComparison = {
      results,
      bestByUtilization,
      bestByEfficiency,
      fastest
    };

    setAlgorithmComparison(comparison);
    setIsComparingAlgorithms(false);

    toast({
      title: "Algorithm Comparison Complete",
      description: `Compared ${algorithms.length} algorithms. Best utilization: ${bestByUtilization.algorithmName} (${bestByUtilization.efficiency.utilization.toFixed(1)}%)`,
    });
  };

  const handleCloseComparison = () => {
    setAlgorithmComparison(null);
  };

  const handleSelectAlgorithmResult = (algorithmValue: string, placements: DesignPlacement[]) => {
    // Update the current algorithm setting
    setCanvasSettings(prev => ({ ...prev, algorithm: algorithmValue as any }));
    
    // Apply the selected placements
    setPlacedInstances(placements);
    
    // Close the comparison modal
    setAlgorithmComparison(null);
    
    toast({
      title: "Algorithm Result Applied",
      description: `Applied ${placements.length} placements from ${algorithmValue} algorithm.`,
    });
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-background text-foreground">
      {/* Left Sidebar - Design Library & Controls */}
      <div className="w-80 bg-card border-r border-border flex flex-col">
        {/* Header */}
        <div className="p-4 border-b border-border">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-xl font-semibold text-foreground">DTF Nesting</h1>
            <Button
              variant="ghost" 
              size="icon"
              onClick={() => setIsDark(!isDark)}
              data-testid="button-theme-toggle"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>
          </div>
          
          {/* New Project / Save */}
          <div className="flex gap-2">
            <Button 
              className="flex-1" 
              onClick={handleNewProject}
              disabled={createProjectMutation.isPending}
              data-testid="button-new-project"
            >
              <Plus className="w-4 h-4 mr-2" />
              New Project
            </Button>
            <Button variant="outline" size="icon" data-testid="button-save-project">
              <Save className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Canvas Controls */}
        <CanvasControls 
          settings={canvasSettings}
          onChange={handleCanvasSettingsChange}
          onAutoNest={handleAutoNest}
          onCompareAlgorithms={handleCompareAlgorithms}
        />

        {/* Design Library */}
        <DesignLibrary 
          projectId={currentProject?.id}
          designs={designs}
          onDesignSelect={setSelectedDesignId}
          selectedDesignId={selectedDesignId}
        />
      </div>

      {/* Main Canvas Area */}
      <div className="flex-1 flex flex-col bg-background">
        <Canvas
          settings={canvasSettings}
          designs={designs}
          placedInstances={placedInstances}
          selectedDesignId={selectedDesignId}
          onDesignSelect={setSelectedDesignId}
          onDesignPlacementChange={handleDesignPlacementChange}
          onEfficiencyUpdate={setEfficiencyMetrics}
          onSettingsChange={handleCanvasSettingsChange}
          onWarningsUpdate={setWarningsSummary}
        />
      </div>

      {/* Right Panel - Properties & Metrics */}
      <PropertiesPanel
        selectedDesign={designs.find((d: Design) => d.id === selectedDesignId)}
        efficiencyMetrics={efficiencyMetrics}
        warningsSummary={warningsSummary}
        onDesignUpdate={(designId, updates) => {
          // Handle design updates
        }}
      />

      {/* Algorithm Comparison Modal */}
      {algorithmComparison && (
        <AlgorithmComparisonDisplay
          comparison={algorithmComparison}
          onClose={handleCloseComparison}
          onSelectResult={handleSelectAlgorithmResult}
        />
      )}
    </div>
  );
}

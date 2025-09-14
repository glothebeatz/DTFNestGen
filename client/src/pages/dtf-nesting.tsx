import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import Canvas from "@/components/Canvas";
import DesignLibrary from "@/components/DesignLibrary";
import CanvasControls from "@/components/CanvasControls";
import PropertiesPanel from "@/components/PropertiesPanel";
import { Button } from "@/components/ui/button";
import { Moon, Sun, Plus, Save } from "lucide-react";
import type { Project, Design } from "@shared/schema";
import type { CanvasSettings, DesignPlacement, EfficiencyMetrics, WarningsSummary } from "@/types/dtf";
import { bottomLeftFill, bestFitDecreasing, firstFitDecreasing } from "@/algorithms/nestingAlgorithms";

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
    materialCostPerCm2: 0.05,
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
    savings: 0
  });

  // Warnings state
  const [warningsSummary, setWarningsSummary] = useState<WarningsSummary>({
    boundaryViolations: 0,
    overlapViolations: 0,
    spacingViolations: 0,
    totalViolations: 0,
    violations: []
  });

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
    </div>
  );
}

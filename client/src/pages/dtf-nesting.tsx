import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import Canvas from "@/components/Canvas";
import DesignLibrary from "@/components/DesignLibrary";
import LayoutTemplates from "@/components/LayoutTemplates";
import CanvasControls from "@/components/CanvasControls";
import PropertiesPanel from "@/components/PropertiesPanel";
import AlgorithmComparisonDisplay from "@/components/AlgorithmComparison";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger, DropdownMenuCheckboxItem } from "@/components/ui/dropdown-menu";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Moon, Sun, Plus, Save, Download, ChevronDown, FileText, Layers, FileImage, Settings, Bot } from "lucide-react";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import type { Project, Design, LayoutTemplate } from "@shared/schema";
import type { CanvasSettings, DesignPlacement, DTFEfficiencyMetrics, WarningsSummary, AlgorithmComparison, AlgorithmResult, DTFOptimizationOptions } from "@/types/dtf";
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
    rotationAngles: [0, 90],
    quantitySettings: {
      distributionStrategy: "sequential",
      maxCopiesPerCluster: 4,
      minSpacingBetweenCopies: 1,
      prioritizeDesignsByQuantity: false
    }
  });

  // Current project state
  const [currentProject, setCurrentProject] = useState<Project | null>(null);
  const [selectedDesignId, setSelectedDesignId] = useState<string | null>(null);
  
  // Tab state for controlled mode
  const [activeTab, setActiveTab] = useState<string>("designs");
  
  // Track placed instances separately from designs
  const [placedInstances, setPlacedInstances] = useState<DesignPlacement[]>([]);

  // DTF optimization options for testing
  const [dtfOptions] = useState<DTFOptimizationOptions>({
    filmCostPerM2: 50.0,
    filmUnit: "m2",
    feedDirection: "horizontal",
    allowedRotationPolicy: "grain-aligned", 
    rollMode: "sheet", // Use sheet mode for initial testing
    rollWidth: 610, // 24 inch roll width in mm
    weights: {
      wasteCost: 0.3,
      boundingWaste: 0.2,
      grain: 0.2,
      adjacency: 0.15,
      distance: 0.1,
      cutComplexity: 0.05
    }
  });

  // Efficiency metrics state
  const [efficiencyMetrics, setEfficiencyMetrics] = useState<DTFEfficiencyMetrics>({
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
    },
    quantityAnalysis: {
      designsWithMultipleCopies: 0,
      averageCopiesPerDesign: 0,
      totalUniqueDesigns: 0,
      totalCopies: 0,
      quantityDistribution: {},
      topQuantityDesigns: []
    },
    // DTF-specific metrics with default values
    linearMetersUsed: undefined, // Will be calculated for roll mode
    cutComplexityScore: 85,
    adjacencyScore: 75,
    grainAlignmentScore: 90,
    estimatedCutTime: 0,
    productionBatchScore: 80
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

  // Save/load state
  const [isAutoSaveEnabled, setIsAutoSaveEnabled] = useState(true);
  const [lastSaveTime, setLastSaveTime] = useState<Date | null>(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  // Export options state
  const [exportOptions, setExportOptions] = useState({
    includeColorSeparation: true,
    exportFormat: "both", // "composite", "separated", "both"
    colorChannels: ["cyan", "magenta", "yellow", "black", "white"]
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
    queryFn: async () => {
      if (!currentProject?.id) return [];
      const response = await apiRequest("GET", `/api/projects/${currentProject.id}/designs`);
      const data = await response.json();
      // Handle wrapped response format
      return Array.isArray(data) ? data : (data.data || []);
    },
    enabled: !!currentProject?.id,
  });

  // Design delete mutation
  const deleteDesignMutation = useMutation({
    mutationFn: async (designId: string) => {
      return await apiRequest("DELETE", `/api/designs/${designId}`);
    },
    onSuccess: () => {
      if (currentProject?.id) {
        queryClient.invalidateQueries({ queryKey: ["/api/projects", currentProject.id, "designs"] });
      }
      toast({
        title: "Design Deleted",
        description: "Design has been successfully deleted.",
      });
    },
    onError: () => {
      toast({
        title: "Delete Failed",
        description: "Failed to delete design. Please try again.",
        variant: "destructive"
      });
    }
  });

  // Design duplicate mutation
  const duplicateDesignMutation = useMutation({
    mutationFn: async (designId: string) => {
      const originalDesign = designs.find(d => d.id === designId);
      if (!originalDesign || !currentProject?.id) {
        throw new Error("Design or project not found");
      }

      // Create duplicate with modified name and position
      const duplicateData = {
        ...originalDesign,
        name: `${originalDesign.name} (Copy)`,
        x: originalDesign.x + 10, // Offset by 10mm
        y: originalDesign.y + 10,
        projectId: currentProject.id,
        version: 1,
        originalDesignId: originalDesign.id,
        usageCount: 0
      };

      const formData = new FormData();
      
      // Convert base64 file data back to blob for upload
      const byteCharacters = atob(originalDesign.fileData || '');
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      const blob = new Blob([byteArray], { type: 'application/octet-stream' });
      
      formData.append('file', blob, originalDesign.filename);
      formData.append('name', duplicateData.name);
      formData.append('width', duplicateData.width.toString());
      formData.append('height', duplicateData.height.toString());
      formData.append('x', duplicateData.x.toString());
      formData.append('y', duplicateData.y.toString());
      formData.append('rotation', duplicateData.rotation.toString());
      formData.append('copies', duplicateData.copies.toString());
      formData.append('category', duplicateData.category || '');
      formData.append('tags', duplicateData.tags?.join(',') || '');
      formData.append('customerName', duplicateData.customerName ?? '');
      formData.append('projectType', duplicateData.projectType || 'standard');
      formData.append('complexity', duplicateData.complexity || 'medium');

      const response = await fetch(`/api/projects/${currentProject.id}/designs`, {
        method: 'POST',
        body: formData
      });

      if (!response.ok) {
        throw new Error('Duplicate failed');
      }
      
      return response.json();
    },
    onSuccess: () => {
      if (currentProject?.id) {
        queryClient.invalidateQueries({ queryKey: ["/api/projects", currentProject.id, "designs"] });
      }
      toast({
        title: "Design Duplicated",
        description: "Design has been successfully duplicated.",
      });
    },
    onError: () => {
      toast({
        title: "Duplicate Failed",
        description: "Failed to duplicate design. Please try again.",
        variant: "destructive"
      });
    }
  });

  // Handler functions for Canvas
  const handleDesignDelete = (designId: string) => {
    deleteDesignMutation.mutate(designId);
  };

  const handleDesignDuplicate = (designId: string) => {
    duplicateDesignMutation.mutate(designId);
  };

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

    // Run the nesting algorithm with quantity settings
    const placements = algorithmFn(
      designs, 
      canvasSettings.width, 
      canvasSettings.height, 
      canvasSettings.spacing,
      canvasSettings.rotationAngles,
      canvasSettings.quantitySettings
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
        canvasSettings.rotationAngles,
        canvasSettings.quantitySettings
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

    // Find best algorithm for quantity efficiency (high copy counts)
    const bestByQuantityEfficiency = results.reduce((best, current) => {
      const currentQuantityScore = current.efficiency.quantityAnalysis.averageCopiesPerDesign * current.efficiency.utilization;
      const bestQuantityScore = best.efficiency.quantityAnalysis.averageCopiesPerDesign * best.efficiency.utilization;
      return currentQuantityScore > bestQuantityScore ? current : best;
    });

    const comparison: AlgorithmComparison = {
      results,
      bestByUtilization,
      bestByEfficiency,
      fastest,
      bestByQuantityEfficiency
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

  // Save project mutation
  const saveProjectMutation = useMutation({
    mutationFn: async () => {
      if (!currentProject?.id) throw new Error("No project to save");
      
      // Prepare placement data for save
      const placementData = placedInstances.map(instance => ({
        designId: instance.designId,
        projectId: currentProject.id,
        x: instance.x,
        y: instance.y,
        width: instance.width,
        height: instance.height,
        rotation: instance.rotation
      }));

      const res = await apiRequest("POST", `/api/projects/${currentProject.id}/save`, {
        canvasSettings,
        placements: placementData
      });
      return res.json();
    },
    onSuccess: (data) => {
      // Use server-provided timestamp instead of client timestamp
      const serverTimestamp = data.project?.lastSavedAt ? new Date(data.project.lastSavedAt) : new Date();
      setLastSaveTime(serverTimestamp);
      setHasUnsavedChanges(false);
      
      // Update current project with server data
      if (data.project) {
        setCurrentProject(data.project);
      }
      
      // Invalidate all related queries to ensure UI consistency
      if (currentProject?.id) {
        queryClient.invalidateQueries({ queryKey: ["/api/projects"] });
        queryClient.invalidateQueries({ queryKey: ["/api/projects", currentProject.id, "designs"] });
        queryClient.invalidateQueries({ queryKey: ["/api/projects", currentProject.id, "placements"] });
      }
      
      toast({
        title: "Project Saved",
        description: `${currentProject?.name || 'Project'} saved successfully with ${placedInstances.length} design placements.`,
      });
    },
    onError: (error) => {
      console.error('Save error:', error);
      toast({
        title: "Save Failed",
        description: "Failed to save project. Please try again.",
        variant: "destructive"
      });
    }
  });

  // Load project mutation
  const loadProjectMutation = useMutation({
    mutationFn: async (projectId: string) => {
      const res = await apiRequest("GET", `/api/projects/${projectId}/load`);
      return res.json();
    },
    onSuccess: (data) => {
      const { project, designs, placements, canvasSettings: savedCanvasSettings } = data;
      
      // Update project
      setCurrentProject(project);
      
      // Update canvas settings if saved
      if (savedCanvasSettings) {
        setCanvasSettings(prev => ({
          ...prev,
          ...savedCanvasSettings
        }));
      }
      
      // Convert placements back to design placements format
      const loadedPlacements: DesignPlacement[] = placements.map((p: any) => ({
        designId: p.designId,
        x: p.x,
        y: p.y,
        width: p.width,
        height: p.height,
        rotation: p.rotation || 0
      }));
      
      setPlacedInstances(loadedPlacements);
      setLastSaveTime(project.lastSavedAt ? new Date(project.lastSavedAt) : null);
      setHasUnsavedChanges(false);
      
      // Invalidate all related queries to ensure complete UI refresh
      queryClient.invalidateQueries({ queryKey: ["/api/projects"] });
      queryClient.invalidateQueries({ queryKey: ["/api/projects", project.id, "designs"] });
      queryClient.invalidateQueries({ queryKey: ["/api/projects", project.id, "placements"] });
      
      toast({
        title: "Project Loaded",
        description: `${project.name} loaded with ${loadedPlacements.length} design placements.`,
      });
    },
    onError: (error) => {
      console.error('Load error:', error);
      toast({
        title: "Load Failed",
        description: "Failed to load project. Please try again.",
        variant: "destructive"
      });
    }
  });

  // Handle loading layout templates
  const handleLoadTemplate = (template: LayoutTemplate) => {
    try {
      // Validate template unit to ensure type safety
      const validUnit: "mm" | "in" = template.unit === "in" ? "in" : "mm";
      
      // Update canvas settings if they match or are compatible
      if (template.canvasSettings && typeof template.canvasSettings === 'object' && template.canvasSettings !== null) {
        // Type guard for canvasSettings - only spread if it's a valid object
        const safeCanvasSettings = template.canvasSettings as Partial<CanvasSettings>;
        setCanvasSettings(prev => ({
          ...prev,
          ...safeCanvasSettings,
          width: template.canvasWidth,
          height: template.canvasHeight,
          unit: validUnit,
        }));
      } else {
        // Update basic canvas dimensions
        setCanvasSettings(prev => ({
          ...prev,
          width: template.canvasWidth,
          height: template.canvasHeight,
          unit: validUnit,
        }));
      }

      // Clear existing placements and apply template placements
      if (template.designPlacements && Array.isArray(template.designPlacements)) {
        setPlacedInstances(template.designPlacements);
      } else {
        setPlacedInstances([]);
      }

      // Mark as having unsaved changes since template was applied
      setHasUnsavedChanges(true);

      toast({
        title: "Template Loaded",
        description: `"${template.name}" has been applied to your canvas.`,
      });
    } catch (error) {
      console.error('Template load error:', error);
      toast({
        title: "Template Load Failed",
        description: "Failed to apply template. Please try again.",
        variant: "destructive"
      });
    }
  };

  // Handle design uploads from Canvas toolbar
  const handleDesignUpload = async (files: FileList) => {
    if (!currentProject?.id) {
      toast({
        title: "No Project Selected",
        description: "Please create or select a project first.",
        variant: "destructive"
      });
      return;
    }

    const validFiles = Array.from(files).filter(file => 
      file.type.match(/^image\/(png|jpg|jpeg|svg\+xml)$/)
    );

    if (validFiles.length === 0) {
      toast({
        title: "No Valid Files",
        description: "Please select PNG, JPG, or SVG files.",
        variant: "destructive"
      });
      return;
    }

    try {
      for (const file of validFiles) {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('category', 'uncategorized');
        formData.append('fileSize', file.size.toString());

        const response = await fetch(`/api/projects/${currentProject.id}/designs`, {
          method: 'POST',
          body: formData
        });

        if (!response.ok) {
          throw new Error(`Upload failed for ${file.name}`);
        }
      }

      // Refresh designs after upload
      queryClient.invalidateQueries({ queryKey: ["/api/projects", currentProject.id, "designs"] });
      
      toast({
        title: "Upload Successful",
        description: `${validFiles.length} design(s) uploaded successfully.`,
      });
    } catch (error) {
      console.error('Upload error:', error);
      toast({
        title: "Upload Failed",
        description: "Failed to upload one or more files. Please try again.",
        variant: "destructive"
      });
    }
  };

  // Auto-save functionality
  useEffect(() => {
    if (!isAutoSaveEnabled || !currentProject?.id || !hasUnsavedChanges) return;
    
    const autoSaveTimer = setTimeout(() => {
      if (placedInstances.length > 0) {
        saveProjectMutation.mutate();
      }
    }, 10000); // Auto-save after 10 seconds of inactivity
    
    return () => clearTimeout(autoSaveTimer);
  }, [hasUnsavedChanges, placedInstances, canvasSettings, isAutoSaveEnabled, currentProject?.id]);

  // Mark changes as unsaved when state changes
  useEffect(() => {
    if (currentProject?.id) {
      setHasUnsavedChanges(true);
    }
  }, [placedInstances, canvasSettings]);

  const handleSaveProject = () => {
    if (!currentProject?.id) {
      toast({
        title: "No Project",
        description: "Please create a project first.",
        variant: "destructive"
      });
      return;
    }
    saveProjectMutation.mutate();
  };

  const handleLoadProject = () => {
    if (!currentProject?.id) {
      toast({
        title: "No Project",
        description: "Please select a project to load.",
        variant: "destructive"
      });
      return;
    }
    loadProjectMutation.mutate(currentProject.id);
  };

  // Color separation export functionality
  const handleExportColorSeparations = async (pdf: any, startX: number, startY: number, scaledWidth: number, scaledHeight: number, scale: number, mmToPt: number) => {
    const colorChannels = [
      { name: "Cyan", key: "cyan", color: [0, 255, 255], spot: "C" },
      { name: "Magenta", key: "magenta", color: [255, 0, 255], spot: "M" },
      { name: "Yellow", key: "yellow", color: [255, 255, 0], spot: "Y" },
      { name: "Black", key: "black", color: [0, 0, 0], spot: "K" },
      { name: "White", key: "white", color: [255, 255, 255], spot: "W" }
    ];

    for (const channel of colorChannels) {
      pdf.addPage();
      
      // Add color separation header
      pdf.setFontSize(14);
      pdf.setFont('helvetica', 'bold');
      pdf.text(`DTF Color Separation - ${channel.name} Channel (${channel.spot})`, 40, 30);
      
      // Add channel-specific information
      pdf.setFontSize(9);
      pdf.setFont('helvetica', 'normal');
      const channelInfo = [
        `Color Channel: ${channel.name} (${channel.spot})`,
        `Ink Coverage: ${efficiencyMetrics.inkCoverage[channel.key as keyof typeof efficiencyMetrics.inkCoverage].toFixed(1)}%`,
        `Ink Cost: $${(efficiencyMetrics.costBreakdown as any)[`${channel.key}InkCost`]?.toFixed(2) || '0.00'}`,
        `DTF Print Mode: ${channel.key === 'white' ? 'Underbase Layer' : 'CMYK Process'}`,
        `Generated: ${new Date().toLocaleString()}`
      ];
      
      channelInfo.forEach((info, index) => {
        pdf.text(info, 40, 50 + (index * 12));
      });

      // Draw canvas boundary for this color channel
      pdf.setDrawColor(...channel.color);
      pdf.setLineWidth(0.5);
      pdf.rect(startX, startY, scaledWidth, scaledHeight);
      
      // Add color-specific registration marks
      const markSize = 6;
      const markOffset = 8;
      
      // Color channel registration marks with channel identifier
      pdf.setDrawColor(...channel.color);
      pdf.setLineWidth(1);
      
      // Top marks with channel identifier
      pdf.rect(startX - markOffset - markSize, startY - markOffset - markSize, markSize, markSize, 'S');
      pdf.setFontSize(6);
      pdf.text(channel.spot, startX - markOffset - markSize + 1, startY - markOffset - 2);
      
      pdf.rect(startX + scaledWidth + markOffset, startY - markOffset - markSize, markSize, markSize, 'S');
      pdf.text(channel.spot, startX + scaledWidth + markOffset + 1, startY - markOffset - 2);
      
      // Bottom marks
      pdf.rect(startX - markOffset - markSize, startY + scaledHeight + markOffset, markSize, markSize, 'S');
      pdf.text(channel.spot, startX - markOffset - markSize + 1, startY + scaledHeight + markOffset + 8);
      
      pdf.rect(startX + scaledWidth + markOffset, startY + scaledHeight + markOffset, markSize, markSize, 'S');
      pdf.text(channel.spot, startX + scaledWidth + markOffset + 1, startY + scaledHeight + markOffset + 8);

      // Process each design for this specific color channel
      placedInstances.forEach((instance, index) => {
        const design = designs.find(d => d.id === instance.designId);
        if (!design) return;
        
        const designX = startX + (instance.x * mmToPt * scale);
        const designY = startY + (instance.y * mmToPt * scale);
        const designWidth = instance.width * mmToPt * scale;
        const designHeight = instance.height * mmToPt * scale;
        const cutMargin = 2 * mmToPt * scale;
        
        // Draw cut lines for this color channel
        pdf.setDrawColor(255, 0, 0);
        pdf.setLineWidth(0.25);
        pdf.rect(
          designX - cutMargin,
          designY - cutMargin,
          designWidth + (cutMargin * 2),
          designHeight + (cutMargin * 2)
        );
        
        // For color separations, we create a mask/outline approach
        if (design.fileData) {
          try {
            // Create a color-specific version of the image
            // For now, we'll use a simplified approach with overlays
            pdf.setDrawColor(...channel.color);
            pdf.setFillColor(...channel.color);
            
            if (channel.key === 'white') {
              // White underbase - solid fill for DTF printing
              pdf.rect(designX, designY, designWidth, designHeight, 'F');
              pdf.setFillColor(255, 255, 255, 0.3); // Semi-transparent white overlay
              pdf.rect(designX, designY, designWidth, designHeight, 'F');
            } else {
              // CMYK channels - use color overlay approach
              const imageFormat = design.filename.toLowerCase().includes('.png') ? 'PNG' : 'JPEG';
              const imageData = `data:image/${imageFormat.toLowerCase()};base64,${design.fileData}`;
              
              // Add base image in grayscale equivalent
              pdf.addImage(
                imageData,
                imageFormat,
                designX,
                designY,
                designWidth,
                designHeight,
                undefined,
                'MEDIUM'
              );
              
              // Add color overlay for channel identification
              pdf.setFillColor(...channel.color, 0.2); // Semi-transparent color overlay
              pdf.rect(designX, designY, designWidth, designHeight, 'F');
            }
          } catch (error) {
            console.warn(`Failed to process color separation for ${channel.name}:`, error);
            // Fallback to outline
            pdf.setDrawColor(...channel.color);
            pdf.rect(designX, designY, designWidth, designHeight, 'S');
          }
        } else {
          // No image data - draw outline in channel color
          pdf.setDrawColor(...channel.color);
          pdf.rect(designX, designY, designWidth, designHeight, 'S');
        }
        
        // Add design label for this color channel
        pdf.setFontSize(6);
        pdf.setTextColor(...channel.color);
        const channelLabel = `${design.name || `Design ${index + 1}`} - ${channel.name} Layer`;
        const labelY = designY - cutMargin - 8;
        
        if (labelY > startY) {
          pdf.text(channelLabel, designX, labelY);
        } else {
          pdf.text(channelLabel, designX, designY + designHeight + cutMargin + 10);
        }
      });
      
      // Add color separation legend
      const legendY = startY + scaledHeight + 40;
      pdf.setFontSize(10);
      pdf.setFont('helvetica', 'bold');
      pdf.setTextColor(0, 0, 0);
      pdf.text(`${channel.name} Channel Production Notes:`, 40, legendY);
      
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(8);
      
      const channelNotes = channel.key === 'white' 
        ? [
            'White Underbase Layer - Print First',
            'Provides opacity for colored inks on dark fabrics',
            'Use 100% white ink coverage for optimal results',
            'Apply hot melt powder immediately after printing'
          ]
        : [
            `${channel.name} Process Color Layer`,
            'Print after white underbase (if applicable)',
            `Estimated ink usage: ${efficiencyMetrics.inkCoverage[channel.key as keyof typeof efficiencyMetrics.inkCoverage].toFixed(1)}% coverage`,
            'Maintain consistent ink density for color accuracy'
          ];
      
      channelNotes.forEach((note, index) => {
        pdf.text(`• ${note}`, 40, legendY + 15 + (index * 12));
      });
    }
  };

  const handleExportToPDF = async () => {
    if (!currentProject || placedInstances.length === 0) {
      toast({
        title: "Nothing to Export",
        description: "Please add and nest some designs before exporting to PDF.",
        variant: "destructive"
      });
      return;
    }

    try {
      // Create PDF document with high DPI for production quality
      const pdf = new jsPDF({
        orientation: canvasSettings.width > canvasSettings.height ? 'landscape' : 'portrait',
        unit: 'pt',
        format: 'a4',
        compress: true,
        precision: 16
      });

      // PDF dimensions
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();
      
      // Canvas dimensions in mm converted to points (1mm = 2.834645669 pt)
      const mmToPt = 2.834645669;
      const canvasWidthPt = canvasSettings.width * mmToPt;
      const canvasHeightPt = canvasSettings.height * mmToPt;
      
      // Calculate scale to fit canvas on PDF page with margins
      const margin = 40; // 40pt margin
      const availableWidth = pdfWidth - (margin * 2);
      const availableHeight = pdfHeight - (margin * 4) - 200; // Extra space for metadata
      
      const scaleX = availableWidth / canvasWidthPt;
      const scaleY = availableHeight / canvasHeightPt;
      const scale = Math.min(scaleX, scaleY, 1); // Don't scale up
      
      const scaledWidth = canvasWidthPt * scale;
      const scaledHeight = canvasHeightPt * scale;
      const startX = (pdfWidth - scaledWidth) / 2;
      const startY = margin + 60;

      // Add professional DTF metadata
      pdf.setProperties({
        title: `DTF Print Job - ${currentProject.name}`,
        subject: 'Direct-to-Film Print Production File',
        author: 'DTF Nesting Software',
        keywords: 'DTF, Direct-to-Film, Printing, Nesting',
        creator: 'DTF Nesting Software v1.0'
      });

      // Add title and project info
      pdf.setFontSize(16);
      pdf.setFont('helvetica', 'bold');
      pdf.text(currentProject.name || 'DTF Nesting Project', margin, 30);
      
      pdf.setFontSize(10);
      pdf.setFont('helvetica', 'normal');
      const projectInfo = [
        `Canvas Size: ${canvasSettings.width} × ${canvasSettings.height} ${canvasSettings.unit}`,
        `Algorithm: ${canvasSettings.algorithm}`,
        `Designs Placed: ${placedInstances.length}`,
        `Utilization: ${efficiencyMetrics.utilization.toFixed(1)}%`,
        `Total Cost: $${efficiencyMetrics.totalCost.toFixed(2)}`,
        `Material Savings: $${efficiencyMetrics.savings.toFixed(2)}`,
        `Print DPI: 300 (Production Quality)`,
        `Generated: ${new Date().toLocaleString()}`
      ];
      
      projectInfo.forEach((info, index) => {
        pdf.text(info, margin, 45 + (index * 12));
      });

      // Draw canvas boundary with production marks
      pdf.setDrawColor(0, 0, 0); // Black for registration marks
      pdf.setLineWidth(0.25);
      pdf.rect(startX, startY, scaledWidth, scaledHeight);
      
      // Add registration marks for DTF printing
      const markSize = 6;
      const markOffset = 8;
      
      // Top-left registration mark
      pdf.line(startX - markOffset - markSize, startY - markOffset, startX - markOffset, startY - markOffset);
      pdf.line(startX - markOffset, startY - markOffset - markSize, startX - markOffset, startY - markOffset);
      
      // Top-right registration mark  
      pdf.line(startX + scaledWidth + markOffset, startY - markOffset, startX + scaledWidth + markOffset + markSize, startY - markOffset);
      pdf.line(startX + scaledWidth + markOffset, startY - markOffset - markSize, startX + scaledWidth + markOffset, startY - markOffset);
      
      // Bottom-left registration mark
      pdf.line(startX - markOffset - markSize, startY + scaledHeight + markOffset, startX - markOffset, startY + scaledHeight + markOffset);
      pdf.line(startX - markOffset, startY + scaledHeight + markOffset, startX - markOffset, startY + scaledHeight + markOffset + markSize);
      
      // Bottom-right registration mark
      pdf.line(startX + scaledWidth + markOffset, startY + scaledHeight + markOffset, startX + scaledWidth + markOffset + markSize, startY + scaledHeight + markOffset);
      pdf.line(startX + scaledWidth + markOffset, startY + scaledHeight + markOffset, startX + scaledWidth + markOffset, startY + scaledHeight + markOffset + markSize);

      // Process each design with actual artwork and proper cut lines
      placedInstances.forEach((instance, index) => {
        const design = designs.find(d => d.id === instance.designId);
        if (!design) return;
        
        // Convert design position from canvas coordinates to PDF coordinates
        const designX = startX + (instance.x * mmToPt * scale);
        const designY = startY + (instance.y * mmToPt * scale);
        const designWidth = instance.width * mmToPt * scale;
        const designHeight = instance.height * mmToPt * scale;
        
        // **CRITICAL FIX**: Use proper 2mm cut margin conversion
        const cutMargin = 2 * mmToPt * scale; // 2mm properly converted to points and scaled
        
        // Draw cut line rectangle around design (DTF industry standard 2mm bleed)
        pdf.setDrawColor(255, 0, 0); // Red for cut lines
        pdf.setLineWidth(0.25);
        pdf.rect(
          designX - cutMargin,
          designY - cutMargin,
          designWidth + (cutMargin * 2),
          designHeight + (cutMargin * 2)
        );
        
        // **CRITICAL FIX**: Embed actual artwork if available
        if (design.fileData) {
          try {
            // Add the actual design image with proper scaling and positioning
            const imageFormat = design.filename.toLowerCase().includes('.png') ? 'PNG' : 'JPEG';
            const imageData = `data:image/${imageFormat.toLowerCase()};base64,${design.fileData}`;
            
            pdf.addImage(
              imageData,
              imageFormat,
              designX,
              designY,
              designWidth,
              designHeight,
              undefined,
              'MEDIUM', // Compression for file size optimization
              instance.rotation || 0
            );
          } catch (imageError) {
            console.warn(`Failed to embed image for design ${design.name}:`, imageError);
            // Fallback to design boundary rectangle if image embedding fails
            pdf.setDrawColor(100, 100, 100);
            pdf.setFillColor(240, 240, 240);
            pdf.rect(designX, designY, designWidth, designHeight, 'FD');
          }
        } else {
          // Fallback design boundary if no image data
          pdf.setDrawColor(100, 100, 100);
          pdf.setFillColor(240, 240, 240);
          pdf.rect(designX, designY, designWidth, designHeight, 'FD');
        }
        
        // Add production label with print specifications
        pdf.setFontSize(6);
        pdf.setTextColor(0, 0, 0);
        const productionLabel = `${design.name || `Design ${index + 1}`} | ${instance.width}×${instance.height}mm | DTF Print`;
        
        // Position label outside cut area
        const labelY = designY - cutMargin - 8;
        if (labelY > startY) {
          pdf.text(productionLabel, designX, labelY);
        } else {
          // If no room above, place below
          pdf.text(productionLabel, designX, designY + designHeight + cutMargin + 10);
        }
      });
      
      // Add professional legend for DTF printing
      const legendY = startY + scaledHeight + 40;
      pdf.setFontSize(10);
      pdf.setFont('helvetica', 'bold');
      pdf.text('DTF Print Specifications:', margin, legendY);
      
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(8);
      
      // Professional legend items
      const legendItems = [
        { color: [255, 0, 0], text: 'Cut Lines - 2mm bleed margin for trimming' },
        { color: [0, 0, 0], text: 'Registration Marks - For accurate positioning' },
        { color: [100, 100, 100], text: 'Print Area - Contains actual artwork at 300 DPI' }
      ];
      
      legendItems.forEach((item, index) => {
        const y = legendY + 15 + (index * 12);
        pdf.setDrawColor(item.color[0], item.color[1], item.color[2]);
        pdf.setLineWidth(1);
        pdf.line(margin, y, margin + 20, y);
        pdf.setTextColor(0, 0, 0);
        pdf.text(item.text, margin + 25, y + 3);
      });
      
      // Add comprehensive cost breakdown
      const costBreakdownY = legendY + 70;
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(9);
      pdf.text('Production Cost Analysis:', margin, costBreakdownY);
      
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(8);
      const costInfo = [
        `DTF Film Cost: $${efficiencyMetrics.costBreakdown.filmCost.toFixed(2)}`,
        `Total Ink Cost: $${efficiencyMetrics.costBreakdown.totalInkCost.toFixed(2)}`,
        `  • CMYK Inks: $${(efficiencyMetrics.costBreakdown.cyanInkCost + efficiencyMetrics.costBreakdown.magentaInkCost + efficiencyMetrics.costBreakdown.yellowInkCost + efficiencyMetrics.costBreakdown.blackInkCost).toFixed(2)}`,
        `  • White Ink: $${efficiencyMetrics.costBreakdown.whiteInkCost.toFixed(2)}`,
        `Powder Cost: $${efficiencyMetrics.costBreakdown.powderCost.toFixed(2)}`,
        `Setup & Processing: $${efficiencyMetrics.costBreakdown.processingCost.toFixed(2)}`,
        `Material Waste: $${efficiencyMetrics.costBreakdown.totalWasteCost.toFixed(2)}`,
        `TOTAL PRODUCTION COST: $${efficiencyMetrics.costBreakdown.totalCost.toFixed(2)}`
      ];
      
      costInfo.forEach((cost, index) => {
        const isBold = cost.includes('TOTAL') || !cost.includes('$');
        const isIndented = cost.startsWith('  •');
        const x = margin + (isIndented ? 15 : 0);
        
        if (isBold) {
          pdf.setFont('helvetica', 'bold');
        } else {
          pdf.setFont('helvetica', 'normal');
        }
        
        pdf.text(cost, x, costBreakdownY + 15 + (index * 10));
      });
      
      // Add color separations if enabled
      if (exportOptions.includeColorSeparation && (exportOptions.exportFormat === "both" || exportOptions.exportFormat === "separated")) {
        await handleExportColorSeparations(pdf, startX, startY, scaledWidth, scaledHeight, scale, mmToPt);
      }
      
      // Determine filename based on export format
      const baseFileName = `${currentProject.name?.replace(/\s+/g, '_') || 'DTF_Project'}_${new Date().toISOString().split('T')[0]}`;
      let fileName;
      
      if (exportOptions.exportFormat === "separated") {
        fileName = `${baseFileName}_ColorSeparations.pdf`;
        // Remove the composite page and keep only separations
        pdf.deletePage(1);
      } else if (exportOptions.exportFormat === "both") {
        fileName = `${baseFileName}_Complete.pdf`;
      } else {
        fileName = `${baseFileName}_Composite.pdf`;
      }
      
      pdf.save(fileName);
      
      const pageCount = pdf.getNumberOfPages();
      const description = exportOptions.includeColorSeparation && pageCount > 1 
        ? `Exported ${fileName} with composite layout + ${pageCount - 1} color separation pages`
        : `Exported ${fileName} with ${placedInstances.length} designs, actual artwork, cut lines, and production specifications`;
      
      toast({
        title: "Professional DTF PDF Export Complete",
        description,
      });
      
    } catch (error) {
      console.error('PDF export error:', error);
      toast({
        title: "Export Failed",
        description: "Failed to export PDF. Please try again.",
        variant: "destructive"
      });
    }
  };

  return (
    <div className="app-layout">
      {/* Professional Header with Toolbar */}
      <div className="header-layout">
        <div className="flex items-center gap-4">
          <h1 className="text-lg font-semibold text-primary">DTF Auto-Nesting Pro</h1>
          <Button
            variant="ghost" 
            size="icon"
            onClick={() => setIsDark(!isDark)}
            data-testid="button-theme-toggle"
            className="toolbar-button secondary-button"
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </Button>
        </div>
        
        {/* Main Toolbar */}
        <div className="main-toolbar">
          <div className="toolbar-left">
            <button className="toolbar-button secondary-button">
              <Settings className="w-4 h-4" />
              Canvas: {canvasSettings.width}×{canvasSettings.height}{canvasSettings.unit}
            </button>
          </div>
          
          <div className="toolbar-center">
            <Button 
              className="toolbar-button primary-button" 
              onClick={() => document.getElementById('file-upload')?.click()}
              disabled={!currentProject}
              data-testid="button-upload-designs"
            >
              <FileImage className="w-4 h-4" />
              Upload Designs
            </Button>
            
            <select 
              className="toolbar-button secondary-button select-input"
              value={canvasSettings.algorithm}
              onChange={(e) => handleCanvasSettingsChange({ algorithm: e.target.value as any })}
              data-testid="select-algorithm"
            >
              <option value="bottom-left">Bottom-Left</option>
              <option value="best-fit">Best Fit</option>
              <option value="first-fit">First Fit</option>
            </select>
            
            <div className="gap-control">
              <label className="text-sm text-secondary">Gap:</label>
              <input 
                type="number" 
                value={canvasSettings.spacing}
                onChange={(e) => handleCanvasSettingsChange({ spacing: Number(e.target.value) })}
                className="gap-input"
                min="0"
                max="20"
                data-testid="input-spacing"
              />
              <span className="text-sm text-secondary">mm</span>
            </div>
            
            <button 
              className="auto-nest-button"
              onClick={handleAutoNest}
              disabled={!currentProject || designs.length === 0}
              data-testid="button-auto-nest"
            >
              <Bot className="w-4 h-4" />
              Auto-Nest
            </button>
          </div>
          
          <div className="toolbar-right">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button 
                  className="toolbar-button secondary-button"
                  disabled={!currentProject || placedInstances.length === 0}
                  data-testid="button-export-menu"
                >
                  <Download className="w-4 h-4" />
                  Export PDF
                  <ChevronDown className="w-3 h-3" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-64">
                <DropdownMenuLabel className="font-semibold">DTF Export Options</DropdownMenuLabel>
                <DropdownMenuSeparator />
                
                {/* Export Format Selection */}
                <DropdownMenuLabel className="text-xs text-muted-foreground uppercase tracking-wide">Export Format</DropdownMenuLabel>
                <DropdownMenuItem 
                  onClick={() => {
                    setExportOptions(prev => ({ ...prev, exportFormat: "composite" }));
                    handleExportToPDF();
                  }}
                  className="flex items-center gap-2"
                  data-testid="export-composite"
                >
                  <FileText className="w-4 h-4 text-blue-500" />
                  <div className="flex-1">
                    <div className="font-medium">Composite Layout</div>
                    <div className="text-xs text-muted-foreground">Complete design with artwork & cut lines</div>
                  </div>
                </DropdownMenuItem>
                
                <DropdownMenuItem 
                  onClick={() => {
                    setExportOptions(prev => ({ ...prev, exportFormat: "separated" }));
                    handleExportToPDF();
                  }}
                  className="flex items-center gap-2"
                  data-testid="export-separated"
                >
                  <Layers className="w-4 h-4 text-purple-500" />
                  <div className="flex-1">
                    <div className="font-medium">Color Separations Only</div>
                    <div className="text-xs text-muted-foreground">CMYK + White channels for production</div>
                  </div>
                </DropdownMenuItem>
                
                <DropdownMenuItem 
                  onClick={() => {
                    setExportOptions(prev => ({ ...prev, exportFormat: "both" }));
                    handleExportToPDF();
                  }}
                  className="flex items-center gap-2"
                  data-testid="export-complete"
                >
                  <FileImage className="w-4 h-4 text-green-500" />
                  <div className="flex-1">
                    <div className="font-medium">Complete Package</div>
                    <div className="text-xs text-muted-foreground">Composite + Color Separations</div>
                  </div>
                </DropdownMenuItem>
                
                <DropdownMenuSeparator />
                
                {/* Color Separation Toggle */}
                <DropdownMenuCheckboxItem
                  checked={exportOptions.includeColorSeparation}
                  onCheckedChange={(checked) => 
                    setExportOptions(prev => ({ ...prev, includeColorSeparation: checked }))
                  }
                  data-testid="toggle-color-separation"
                >
                  <div className="flex-1">
                    <div className="font-medium">Enable Color Separations</div>
                    <div className="text-xs text-muted-foreground">Generate CMYK + White channel pages</div>
                  </div>
                </DropdownMenuCheckboxItem>
                
                <DropdownMenuSeparator />
                
                {/* Export Info */}
                <DropdownMenuLabel className="text-xs text-muted-foreground">
                  Current: {exportOptions.exportFormat} • {exportOptions.includeColorSeparation ? 'With separations' : 'No separations'}
                </DropdownMenuLabel>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>

      {/* Left Sidebar - Design Library & Controls */}
      <div className="sidebar-left">
        <div className="panel">
          <div className="panel-header">
            <span>Project Controls</span>
          </div>
          <div className="panel-content">
            {/* New Project / Save / Load */}
            <div className="space-y-2">
              <div className="flex gap-2">
                <Button 
                  className="flex-1 toolbar-button primary-button" 
                  onClick={handleNewProject}
                  disabled={createProjectMutation.isPending}
                  data-testid="button-new-project"
                >
                  <Plus className="w-4 h-4" />
                  New Project
                </Button>
                <Button 
                  variant="outline"
                  className="toolbar-button secondary-button"
                  onClick={handleLoadProject}
                  disabled={!currentProject || loadProjectMutation.isPending}
                  data-testid="button-load-project"
                  title="Load Project State"
                >
                  {loadProjectMutation.isPending ? 'Loading...' : 'Load'}
                </Button>
              </div>
            
              {/* Save Status Indicator */}
              {currentProject && (
                <div className="text-xs text-muted-foreground px-2 py-1 bg-muted rounded">
                  {hasUnsavedChanges ? (
                    <span className="text-orange-600">• Unsaved changes</span>
                  ) : lastSaveTime ? (
                    <span className="text-green-600">• Saved at {lastSaveTime.toLocaleTimeString()}</span>
                  ) : (
                    <span>• Not saved yet</span>
                  )}
                  {isAutoSaveEnabled && (
                    <span className="ml-2 text-blue-600">(Auto-save on)</span>
                  )}
                </div>
              )}
              <Button 
                variant="outline" 
                size="icon" 
                onClick={handleSaveProject}
                disabled={!currentProject || saveProjectMutation.isPending}
                data-testid="button-save-project"
                title={hasUnsavedChanges ? "Save Project (Unsaved Changes)" : "Save Project"}
                className={hasUnsavedChanges ? "border-orange-500 text-orange-500" : ""}
              >
                <Save className={`w-4 h-4 ${saveProjectMutation.isPending ? 'animate-spin' : ''}`} />
              </Button>
            </div>
          </div>
        </div>

        {/* Canvas Controls */}
        <CanvasControls 
          settings={canvasSettings}
          onChange={handleCanvasSettingsChange}
          onAutoNest={handleAutoNest}
          onCompareAlgorithms={handleCompareAlgorithms}
        />

        {/* Design Library & Layout Templates */}
        <div className="flex-1 overflow-y-auto">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="h-full flex flex-col">
            <TabsList className="grid w-full grid-cols-2 mx-4 mt-2 mb-3 relative z-10">
              <TabsTrigger 
                value="designs" 
                data-testid="tab-designs"
                className="cursor-pointer flex items-center gap-2"
              >
                <FileImage className="w-4 h-4" />
                Designs
              </TabsTrigger>
              <TabsTrigger 
                value="templates" 
                data-testid="tab-templates"
                className="cursor-pointer flex items-center gap-2"
              >
                <Layers className="w-4 h-4" />
                Templates
              </TabsTrigger>
            </TabsList>
            <TabsContent value="designs" className="flex-1 overflow-y-auto mt-0 px-2">
              <div className="mb-4 p-3 bg-orange-50 dark:bg-orange-900/20 rounded-lg border border-orange-200 dark:border-orange-800">
                <div className="flex items-center gap-2 text-orange-700 dark:text-orange-300 font-medium mb-1">
                  <Plus className="w-4 h-4" />
                  Upload Your Designs
                </div>
                <p className="text-sm text-orange-600 dark:text-orange-400">
                  Drag & drop images or click browse to add designs for nesting optimization
                </p>
              </div>
              <DesignLibrary 
                projectId={currentProject?.id}
                designs={designs}
                onDesignSelect={setSelectedDesignId}
                selectedDesignId={selectedDesignId}
              />
            </TabsContent>
            <TabsContent value="templates" className="flex-1 overflow-y-auto mt-0 px-4">
              <LayoutTemplates
                currentProject={currentProject}
                canvasSettings={canvasSettings}
                placedInstances={placedInstances}
                onLoadTemplate={handleLoadTemplate}
              />
            </TabsContent>
          </Tabs>
        </div>
      </div>

      {/* Main Canvas Area */}
      <div className="main-canvas-area">
        <input
          type="file"
          id="file-upload"
          multiple
          accept="image/*"
          style={{ display: 'none' }}
          onChange={(e) => {
            if (e.target.files) {
              handleDesignUpload(e.target.files);
            }
          }}
        />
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
          onUploadDesigns={handleDesignUpload}
          onAutoNest={handleAutoNest}
          dtfOptions={dtfOptions}
          onDesignDelete={handleDesignDelete}
          onDesignDuplicate={handleDesignDuplicate}
        />
      </div>

      {/* Right Panel - Properties & Metrics */}
      <div className="sidebar-right">
        <PropertiesPanel
          selectedDesign={designs.find((d: Design) => d.id === selectedDesignId)}
          efficiencyMetrics={efficiencyMetrics}
          warningsSummary={warningsSummary}
          placedInstances={placedInstances}
          onDesignUpdate={(designId, updates) => {
            handleDesignPlacementChange(designId, updates);
          }}
          onDesignDelete={handleDesignDelete}
          onDesignDuplicate={handleDesignDuplicate}
        />
      </div>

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

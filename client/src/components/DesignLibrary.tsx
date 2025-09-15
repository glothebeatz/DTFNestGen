import { useState, useRef, useMemo } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { 
  CloudUpload, Image, Trash2, AlertTriangle, Search, Filter, Tag, 
  Calendar, User, BarChart3, Grid, List, CheckSquare, Copy, 
  FolderOpen, Star, TrendingUp, Clock, FileImage, Download,
  Edit3, RotateCw, Layers, Palette, Archive, Eye, X
} from "lucide-react";
import type { Design } from "@shared/schema";

interface DesignLibraryProps {
  projectId: string | undefined;
  designs: Design[];
  onDesignSelect: (designId: string | null) => void;
  selectedDesignId: string | null;
}

type ViewMode = "grid" | "list";
type SortBy = "name" | "date" | "size" | "usage" | "customer";
type FilterCategory = "all" | "logos" | "text" | "graphics" | "customer-specific" | "uncategorized";

export default function DesignLibrary({ 
  projectId, 
  designs, 
  onDesignSelect, 
  selectedDesignId 
}: DesignLibraryProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // State for advanced features
  const [isDragOver, setIsDragOver] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<FilterCategory>("all");
  const [sortBy, setSortBy] = useState<SortBy>("date");
  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [selectedDesigns, setSelectedDesigns] = useState<Set<string>>(new Set());
  const [showAnalytics, setShowAnalytics] = useState(false);
  const [imageErrors, setImageErrors] = useState<Set<string>>(new Set());

  // Advanced upload state for categorization
  const [uploadCategory, setUploadCategory] = useState("uncategorized");
  const [uploadCustomer, setUploadCustomer] = useState("");
  const [uploadTags, setUploadTags] = useState("");

  const uploadDesignMutation = useMutation({
    mutationFn: async (formData: FormData) => {
      const res = await fetch(`/api/projects/${projectId}/designs`, {
        method: 'POST',
        body: formData,
        credentials: 'include'
      });
      if (!res.ok) throw new Error('Upload failed');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/projects", projectId, "designs"] });
      toast({ title: "Design uploaded successfully" });
    },
    onError: () => {
      toast({ title: "Upload failed", description: "Please try again", variant: "destructive" });
    }
  });

  const deleteDesignMutation = useMutation({
    mutationFn: async (designId: string) => {
      await apiRequest("DELETE", `/api/designs/${designId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/projects", projectId, "designs"] });
      toast({ title: "Design deleted" });
    }
  });

  const bulkDeleteMutation = useMutation({
    mutationFn: async (designIds: string[]) => {
      await Promise.all(designIds.map(id => apiRequest("DELETE", `/api/designs/${id}`)));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/projects", projectId, "designs"] });
      setSelectedDesigns(new Set());
      toast({ title: `${selectedDesigns.size} designs deleted` });
    }
  });

  const duplicateDesignMutation = useMutation({
    mutationFn: async (designId: string) => {
      const design = designs.find(d => d.id === designId);
      if (!design) throw new Error('Design not found');
      
      // Calculate next version number - find highest version of same original design
      const originalId = design.originalDesignId || design.id;
      const relatedDesigns = designs.filter(d => 
        d.originalDesignId === originalId || d.id === originalId
      );
      const maxVersion = Math.max(...relatedDesigns.map(d => d.version || 1), 0);
      const nextVersion = maxVersion + 1;
      
      const formData = new FormData();
      formData.append('name', `${design.name} (v${nextVersion})`);
      formData.append('width', design.width.toString());
      formData.append('height', design.height.toString());
      formData.append('x', design.x.toString());
      formData.append('y', design.y.toString());
      formData.append('rotation', design.rotation.toString());
      formData.append('copies', design.copies.toString());
      
      // Copy all advanced metadata
      formData.append('category', design.category || 'uncategorized');
      formData.append('customerName', design.customerName || '');
      formData.append('projectType', design.projectType || 'standard');
      formData.append('complexity', design.complexity || 'medium');
      formData.append('tags', getDesignTags(design).join(', '));
      
      // Set versioning information
      formData.append('version', nextVersion.toString());
      formData.append('originalDesignId', originalId);
      
      // Copy file data if available
      if (design.fileData) {
        // Create a blob from base64 data for proper file upload
        const byteCharacters = atob(design.fileData);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
          byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);
        const blob = new Blob([byteArray], { type: 'image/png' });
        const file = new File([blob], design.filename || 'duplicated-design.png', { type: 'image/png' });
        formData.append('file', file);
      }
      
      const res = await fetch(`/api/projects/${projectId}/designs`, {
        method: 'POST',
        body: formData,
        credentials: 'include'
      });
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({ message: 'Duplication failed' }));
        throw new Error(errorData.message || 'Duplication failed');
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/projects", projectId, "designs"] });
      toast({ title: "Design duplicated with versioning", description: "New version created successfully" });
    },
    onError: (error) => {
      toast({ 
        title: "Duplication failed", 
        description: error.message,
        variant: "destructive" 
      });
    }
  });

  // Safe type guard and getter for tags
  const getDesignTags = (design: Design): string[] => {
    if (!design.tags) return [];
    if (Array.isArray(design.tags)) {
      return (design.tags as string[]).filter(tag => typeof tag === 'string');
    }
    return [];
  };

  const hasDesignTags = (design: Design): boolean => {
    return getDesignTags(design).length > 0;
  };

  // Advanced filtering and sorting
  const filteredAndSortedDesigns = useMemo(() => {
    let filtered = designs.filter((design) => {
      // Search filter
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        const matchesName = design.name.toLowerCase().includes(query);
        const matchesCustomer = design.customerName?.toLowerCase().includes(query);
        const matchesTags = getDesignTags(design).some(tag => tag.toLowerCase().includes(query));
        if (!matchesName && !matchesCustomer && !matchesTags) return false;
      }

      // Category filter
      if (selectedCategory !== "all") {
        if (design.category !== selectedCategory) return false;
      }

      return true;
    });

    // Sort designs
    filtered.sort((a, b) => {
      switch (sortBy) {
        case "name":
          return a.name.localeCompare(b.name);
        case "date":
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        case "size":
          return (b.width * b.height) - (a.width * a.height);
        case "usage":
          return (b.usageCount || 0) - (a.usageCount || 0);
        case "customer":
          return (a.customerName || "").localeCompare(b.customerName || "");
        default:
          return 0;
      }
    });

    return filtered;
  }, [designs, searchQuery, selectedCategory, sortBy]);

  // Analytics calculations
  const analytics = useMemo(() => {
    const totalDesigns = designs.length;
    const categoryCounts = designs.reduce((acc, design) => {
      const category = design.category || 'uncategorized';
      acc[category] = (acc[category] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const averageSize = designs.length > 0 ? 
      designs.reduce((sum, design) => sum + (design.width * design.height), 0) / designs.length : 0;

    const totalUsage = designs.reduce((sum, design) => sum + (design.usageCount || 0), 0);
    const mostUsedDesign = designs.reduce((max, design) => 
      (design.usageCount || 0) > (max.usageCount || 0) ? design : max, designs[0]);

    return {
      totalDesigns,
      categoryCounts,
      averageSize: Math.round(averageSize),
      totalUsage,
      mostUsedDesign
    };
  }, [designs]);

  const handleFileSelect = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      handleFiles(Array.from(files));
    }
  };

  const handleFiles = async (files: File[]) => {
    if (!projectId) return;

    for (const file of files) {
      if (!file.type.match(/^image\/(png|jpg|jpeg|svg\+xml)$/)) {
        toast({ 
          title: "Unsupported file type", 
          description: `${file.name} is not supported. Use PNG, JPG, or SVG.`,
          variant: "destructive" 
        });
        continue;
      }

      const formData = new FormData();
      formData.append('file', file);
      formData.append('name', file.name);
      formData.append('width', '100'); // Default width
      formData.append('height', '100'); // Default height
      formData.append('category', uploadCategory);
      formData.append('customerName', uploadCustomer);
      formData.append('tags', uploadTags);
      formData.append('fileSize', file.size.toString());

      await uploadDesignMutation.mutateAsync(formData);
    }
    
    // Reset upload settings
    setUploadCategory("uncategorized");
    setUploadCustomer("");
    setUploadTags("");
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    
    const files = Array.from(e.dataTransfer.files);
    handleFiles(files);
  };

  const handleDesignClick = (design: Design) => {
    onDesignSelect(design.id === selectedDesignId ? null : design.id);
  };

  const handleDesignSelect = (designId: string, checked: boolean) => {
    const newSelected = new Set(selectedDesigns);
    if (checked) {
      newSelected.add(designId);
    } else {
      newSelected.delete(designId);
    }
    setSelectedDesigns(newSelected);
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedDesigns(new Set(filteredAndSortedDesigns.map(d => d.id)));
    } else {
      setSelectedDesigns(new Set());
    }
  };

  const handleDeleteDesign = (e: React.MouseEvent, designId: string) => {
    e.stopPropagation();
    deleteDesignMutation.mutate(designId);
  };

  const handleBulkDelete = () => {
    if (selectedDesigns.size === 0) return;
    bulkDeleteMutation.mutate(Array.from(selectedDesigns));
  };

  const handleDuplicateDesign = (e: React.MouseEvent, designId: string) => {
    e.stopPropagation();
    duplicateDesignMutation.mutate(designId);
  };

  const getDesignIcon = (design: Design) => {
    const category = design.category || 'uncategorized';
    switch (category) {
      case 'logos': return <Image className="w-4 h-4 text-blue-500" />;
      case 'text': return <FileImage className="w-4 h-4 text-green-500" />;
      case 'graphics': return <Palette className="w-4 h-4 text-purple-500" />;
      case 'customer-specific': return <User className="w-4 h-4 text-orange-500" />;
      default: return <Image className="w-4 h-4 text-gray-500" />;
    }
  };

  const renderDesignThumbnail = (design: Design, size: 'small' | 'large' = 'small') => {
    const sizeClasses = size === 'large' ? 'w-15 h-15' : 'w-6 h-6';
    const padding = size === 'large' ? 'p-1' : 'p-0.5';
    const hasImageError = imageErrors.has(design.id);
    
    if (design.fileData && !hasImageError) {
      // Extract file extension from filename to determine format with null safety
      const filename = design.filename || 'unknown.png';
      const fileExtension = filename.toLowerCase().split('.').pop();
      let mimeType = 'image/png'; // default
      
      if (fileExtension === 'jpg' || fileExtension === 'jpeg') {
        mimeType = 'image/jpeg';
      } else if (fileExtension === 'svg') {
        mimeType = 'image/svg+xml';
      }
      
      const imageSrc = `data:${mimeType};base64,${design.fileData}`;
      
      return (
        <div className={`${sizeClasses} bg-white dark:bg-gray-800 rounded border border-border ${padding} flex items-center justify-center overflow-hidden`}>
          <img 
            src={imageSrc} 
            alt={design.name}
            className="w-full h-full object-contain"
            onError={() => {
              // Use React state to handle errors safely
              setImageErrors(prev => {
                const newSet = new Set(prev);
                newSet.add(design.id);
                return newSet;
              });
            }}
          />
        </div>
      );
    } else {
      // Fallback to category icon if no image data or image error
      return (
        <div className={`${sizeClasses} bg-primary/20 rounded border border-primary/30 flex items-center justify-center flex-shrink-0`}>
          {getDesignIcon(design)}
        </div>
      );
    }
  };

  const formatFileSize = (bytes?: number | null) => {
    if (!bytes) return "Unknown";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const formatDate = (date: string | Date) => {
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    return dateObj.toLocaleDateString();
  };

  return (
    <div className="p-4 flex-1 flex flex-col">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-medium text-foreground">Design Library</h3>
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setShowAnalytics(!showAnalytics)}
            className="w-8 h-8"
            data-testid="button-toggle-analytics"
          >
            <BarChart3 className="w-4 h-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setViewMode(viewMode === "grid" ? "list" : "grid")}
            className="w-8 h-8"
            data-testid="button-toggle-view"
          >
            {viewMode === "grid" ? <List className="w-4 h-4" /> : <Grid className="w-4 h-4" />}
          </Button>
        </div>
      </div>

      {/* Analytics Panel */}
      {showAnalytics && (
        <div className="bg-muted/50 rounded-lg p-3 mb-4">
          <h4 className="text-xs font-medium mb-2 flex items-center gap-1">
            <BarChart3 className="w-3 h-3" />
            Design Analytics
          </h4>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div>
              <span className="text-muted-foreground">Total Designs:</span>
              <span className="ml-1 font-medium">{analytics.totalDesigns}</span>
            </div>
            <div>
              <span className="text-muted-foreground">Avg Size:</span>
              <span className="ml-1 font-medium">{analytics.averageSize}mm²</span>
            </div>
            <div>
              <span className="text-muted-foreground">Total Usage:</span>
              <span className="ml-1 font-medium">{analytics.totalUsage}</span>
            </div>
            <div>
              <span className="text-muted-foreground">Most Used:</span>
              <span className="ml-1 font-medium truncate">{analytics.mostUsedDesign?.name || "None"}</span>
            </div>
          </div>
          <div className="mt-2">
            <span className="text-muted-foreground text-xs">Categories: </span>
            <div className="flex flex-wrap gap-1 mt-1">
              {Object.entries(analytics.categoryCounts).map(([category, count]) => (
                <Badge key={category} variant="secondary" className="text-xs">
                  {category}: {count}
                </Badge>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Search and Filter Controls */}
      <div className="space-y-3 mb-4">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-2 top-2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search designs, customers, tags..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 h-8 text-sm"
              data-testid="input-search-designs"
            />
          </div>
          <Select value={selectedCategory} onValueChange={(value) => setSelectedCategory(value as FilterCategory)}>
            <SelectTrigger className="w-32 h-8 text-sm" data-testid="select-category-filter">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              <SelectItem value="logos">Logos</SelectItem>
              <SelectItem value="text">Text</SelectItem>
              <SelectItem value="graphics">Graphics</SelectItem>
              <SelectItem value="customer-specific">Customer</SelectItem>
              <SelectItem value="uncategorized">Uncategorized</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Label className="text-xs text-muted-foreground">Sort by:</Label>
            <Select value={sortBy} onValueChange={(value) => setSortBy(value as SortBy)}>
              <SelectTrigger className="w-24 h-7 text-xs" data-testid="select-sort-by">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="date">Date</SelectItem>
                <SelectItem value="name">Name</SelectItem>
                <SelectItem value="size">Size</SelectItem>
                <SelectItem value="usage">Usage</SelectItem>
                <SelectItem value="customer">Customer</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {selectedDesigns.size > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">
                {selectedDesigns.size} selected
              </span>
              <Button
                variant="destructive"
                size="sm"
                onClick={handleBulkDelete}
                className="h-6 text-xs"
                data-testid="button-bulk-delete"
              >
                <Trash2 className="w-3 h-3 mr-1" />
                Delete
              </Button>
            </div>
          )}
        </div>

        {filteredAndSortedDesigns.length > 0 && (
          <div className="flex items-center gap-2">
            <Checkbox
              checked={selectedDesigns.size === filteredAndSortedDesigns.length}
              onCheckedChange={handleSelectAll}
              data-testid="checkbox-select-all"
            />
            <Label className="text-xs text-muted-foreground">Select all ({filteredAndSortedDesigns.length})</Label>
          </div>
        )}
      </div>

      {/* Upload Zone with Advanced Settings */}
      <div className="mb-6">
        <div 
          className={`
            rounded-lg p-6 text-center border-2 border-dashed transition-all duration-200 cursor-pointer hover:border-orange-400 hover:bg-orange-50/50 dark:hover:bg-orange-900/20
            ${isDragOver ? 'border-orange-500 bg-orange-50 dark:bg-orange-900/30 scale-102' : 'border-gray-300 dark:border-gray-600 bg-gray-50/50 dark:bg-gray-800/50'}
          `}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={handleFileSelect}
          data-testid="upload-zone"
        >
          <div className="flex flex-col items-center">
            <div className="p-3 bg-orange-100 dark:bg-orange-900/30 rounded-full mb-3">
              <CloudUpload className="w-8 h-8 text-orange-600 dark:text-orange-400" />
            </div>
            <h4 className="font-semibold text-gray-900 dark:text-white mb-1">Upload Your Designs</h4>
            <p className="text-sm text-gray-600 dark:text-gray-300 mb-3">Drag & drop PNG, JPG, or SVG files here or click to browse</p>
          </div>
          
          {/* Upload Settings */}
          <div className="grid grid-cols-3 gap-2 mb-3 max-w-md mx-auto">
            <Select value={uploadCategory} onValueChange={setUploadCategory}>
              <SelectTrigger className="h-7 text-xs">
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="uncategorized">Uncategorized</SelectItem>
                <SelectItem value="logos">Logos</SelectItem>
                <SelectItem value="text">Text</SelectItem>
                <SelectItem value="graphics">Graphics</SelectItem>
                <SelectItem value="customer-specific">Customer</SelectItem>
              </SelectContent>
            </Select>
            <Input
              placeholder="Customer"
              value={uploadCustomer}
              onChange={(e) => setUploadCustomer(e.target.value)}
              className="h-7 text-xs"
              data-testid="input-upload-customer"
            />
            <Input
              placeholder="Tags (comma-separated)"
              value={uploadTags}
              onChange={(e) => setUploadTags(e.target.value)}
              className="h-7 text-xs"
              data-testid="input-upload-tags"
            />
          </div>

          <Button 
            variant="secondary" 
            size="sm" 
            onClick={handleFileSelect}
            disabled={uploadDesignMutation.isPending}
            data-testid="button-select-files"
          >
            {uploadDesignMutation.isPending ? "Uploading..." : "Select Files"}
          </Button>
          
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".png,.jpg,.jpeg,.svg"
            className="hidden"
            onChange={handleFileChange}
          />
        </div>
      </div>
      
      {/* Design List/Grid */}
      <div className="flex-1 overflow-y-auto">
        {filteredAndSortedDesigns.length === 0 ? (
          <div className="text-center text-muted-foreground py-8">
            <Image className="w-12 h-12 mx-auto mb-2 opacity-50" />
            <p className="text-sm">
              {designs.length === 0 ? "No designs uploaded yet" : "No designs match your filters"}
            </p>
          </div>
        ) : viewMode === "grid" ? (
          <div className="grid grid-cols-2 gap-2">
            {filteredAndSortedDesigns.map((design) => (
              <div
                key={design.id}
                className={`
                  bg-muted rounded-md p-2 cursor-pointer transition-all hover:bg-muted/80
                  ${selectedDesignId === design.id ? 'ring-2 ring-primary' : ''}
                `}
                onClick={() => handleDesignClick(design)}
                data-testid={`design-item-${design.id}`}
              >
                <div className="flex flex-col gap-2">
                  {/* Thumbnail Section */}
                  <div className="relative">
                    <div 
                      className="cursor-pointer transition-transform hover:scale-105"
                      onClick={(e) => {
                        e.stopPropagation();
                        // Add design to canvas when thumbnail is clicked
                        handleDesignClick(design);
                      }}
                      data-testid={`thumbnail-${design.id}`}
                    >
                      {renderDesignThumbnail(design, 'large')}
                    </div>
                    <Checkbox
                      checked={selectedDesigns.has(design.id)}
                      onCheckedChange={(checked) => handleDesignSelect(design.id, checked as boolean)}
                      onClick={(e) => e.stopPropagation()}
                      className="absolute top-1 right-1 bg-white dark:bg-gray-800 border border-border rounded"
                      data-testid={`checkbox-select-${design.id}`}
                    />
                  </div>
                  
                  {/* Design Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1 mb-1">
                      <p className="text-xs font-medium text-foreground truncate" title={design.name}>
                        {design.name}
                      </p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-xs text-muted-foreground">
                        {design.width}×{design.height}mm • {formatFileSize(design.fileSize)}
                      </p>
                      {design.customerName && (
                        <Badge variant="outline" className="text-xs">
                          <User className="w-2 h-2 mr-1" />
                          {design.customerName}
                        </Badge>
                      )}
                      {design.usageCount && design.usageCount > 0 && (
                        <div className="flex items-center gap-1">
                          <TrendingUp className="w-2 h-2 text-success" />
                          <span className="text-xs text-success">{design.usageCount} uses</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
                
                <div className="flex items-center justify-between mt-2">
                  <div className="flex items-center gap-1">
                    <span className="text-xs bg-success/20 text-success px-2 py-0.5 rounded">
                      {design.copies}x
                    </span>
                    {hasDesignTags(design) && (
                      <Tag className="w-3 h-3 text-muted-foreground" />
                    )}
                    {getDesignTags(design).length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {getDesignTags(design).slice(0, 2).map((tag, index) => (
                          <Badge key={index} variant="secondary" className="text-xs px-1 py-0">
                            {tag}
                          </Badge>
                        ))}
                        {getDesignTags(design).length > 2 && (
                          <Badge variant="secondary" className="text-xs px-1 py-0">
                            +{getDesignTags(design).length - 2}
                          </Badge>
                        )}
                      </div>
                    )}
                  </div>
                  <div className="flex gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="w-5 h-5 text-muted-foreground hover:text-foreground"
                      onClick={(e) => handleDuplicateDesign(e, design.id)}
                      data-testid={`button-duplicate-${design.id}`}
                    >
                      <Copy className="w-3 h-3" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="w-5 h-5 text-destructive hover:text-destructive/80"
                      onClick={(e) => handleDeleteDesign(e, design.id)}
                      data-testid={`button-delete-${design.id}`}
                    >
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-1">
            {filteredAndSortedDesigns.map((design) => (
              <div
                key={design.id}
                className={`
                  bg-muted rounded-md p-2 cursor-pointer transition-all hover:bg-muted/80
                  ${selectedDesignId === design.id ? 'ring-2 ring-primary' : ''}
                `}
                onClick={() => handleDesignClick(design)}
                data-testid={`design-item-${design.id}`}
              >
                <div className="flex items-center gap-2">
                  <Checkbox
                    checked={selectedDesigns.has(design.id)}
                    onCheckedChange={(checked) => handleDesignSelect(design.id, checked as boolean)}
                    onClick={(e) => e.stopPropagation()}
                    data-testid={`checkbox-select-${design.id}`}
                  />
                  <div 
                    className="cursor-pointer transition-transform hover:scale-110 flex-shrink-0"
                    onClick={(e) => {
                      e.stopPropagation();
                      // Add design to canvas when thumbnail is clicked
                      handleDesignClick(design);
                    }}
                    data-testid={`thumbnail-list-${design.id}`}
                  >
                    {renderDesignThumbnail(design, 'small')}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-xs font-medium text-foreground truncate" title={design.name}>
                        {design.name}
                      </p>
                      <Badge variant="secondary" className="text-xs">
                        {design.category || 'uncategorized'}
                      </Badge>
                      {design.customerName && (
                        <Badge variant="outline" className="text-xs">
                          {design.customerName}
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-4 text-xs text-muted-foreground mt-1">
                      <span>{design.width}×{design.height}mm</span>
                      <span>{formatFileSize(design.fileSize)}</span>
                      <span>{formatDate(design.createdAt)}</span>
                      {design.usageCount && design.usageCount > 0 && (
                        <span className="text-success">{design.usageCount} uses</span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="text-xs bg-success/20 text-success px-2 py-1 rounded">
                      {design.copies}x
                    </span>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="w-6 h-6 text-muted-foreground hover:text-foreground"
                      onClick={(e) => handleDuplicateDesign(e, design.id)}
                      data-testid={`button-duplicate-${design.id}`}
                    >
                      <Copy className="w-3 h-3" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="w-6 h-6 text-destructive hover:text-destructive/80"
                      onClick={(e) => handleDeleteDesign(e, design.id)}
                      data-testid={`button-delete-${design.id}`}
                    >
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
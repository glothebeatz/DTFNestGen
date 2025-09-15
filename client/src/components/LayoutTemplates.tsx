import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { 
  Save, 
  Folder, 
  User, 
  Globe, 
  Star, 
  Clock, 
  Target,
  Tag,
  Plus,
  Download,
  Trash2,
  Edit,
  Eye,
  Layout,
  Search
} from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { LayoutTemplate, Project } from "@shared/schema";
import type { DesignPlacement } from "@/types/dtf";
import { format } from "date-fns";

interface LayoutTemplatesProps {
  currentProject: Project | null;
  canvasSettings: any;
  placedInstances: DesignPlacement[];
  onLoadTemplate: (template: LayoutTemplate) => void;
}

const templateFormSchema = z.object({
  name: z.string().min(1, "Template name is required"),
  description: z.string().optional(),
  category: z.enum(["smart", "customer-specific", "standard", "custom"]),
  customerName: z.string().optional(),
  tags: z.string().optional(),
  targetDesignTypes: z.string().optional(),
  isPublic: z.boolean().default(false),
});

type TemplateFormData = z.infer<typeof templateFormSchema>;

const categoryColors = {
  'smart': 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200',
  'customer-specific': 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
  'standard': 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
  'custom': 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200',
};

function TemplateCard({ template, onLoad, onDelete }: { 
  template: LayoutTemplate; 
  onLoad: (template: LayoutTemplate) => void;
  onDelete: (id: string) => void;
}) {
  const [isLoading, setIsLoading] = useState(false);

  const handleLoad = async () => {
    setIsLoading(true);
    try {
      // Update usage count
      await apiRequest("PATCH", `/api/templates/${template.id}/use`);
      onLoad(template);
    } finally {
      setIsLoading(false);
    }
  };

  const tags = Array.isArray(template.tags) ? template.tags : [];
  const targetDesignTypes = Array.isArray(template.targetDesignTypes) ? template.targetDesignTypes : [];

  return (
    <Card className="hover:shadow-md transition-shadow" data-testid={`template-card-${template.id}`}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <CardTitle className="text-lg flex items-center gap-2">
              <Layout className="w-4 h-4" />
              <span data-testid={`template-name-${template.id}`}>{template.name}</span>
            </CardTitle>
            {template.description && (
              <p className="text-sm text-muted-foreground" data-testid={`template-description-${template.id}`}>
                {template.description}
              </p>
            )}
          </div>
          <div className="flex flex-col gap-2">
            <Badge className={categoryColors[template.category as keyof typeof categoryColors]} data-testid={`template-category-${template.id}`}>
              {template.category.replace('-', ' ').toUpperCase()}
            </Badge>
            {template.isPublic && (
              <Badge variant="outline" className="text-xs">
                <Globe className="w-3 h-3 mr-1" />
                Public
              </Badge>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Target className="w-4 h-4" />
              <span className="font-medium">Canvas:</span>
              <span data-testid={`template-dimensions-${template.id}`}>
                {template.canvasWidth}×{template.canvasHeight}{template.unit}
              </span>
            </div>
            {template.designCount && template.designCount > 0 && (
              <div className="flex items-center gap-2">
                <span className="font-medium">Designs:</span>
                <span data-testid={`template-design-count-${template.id}`}>{template.designCount}</span>
              </div>
            )}
            {template.averageUtilization && template.averageUtilization > 0 && (
              <div className="flex items-center gap-2">
                <Star className="w-4 h-4" />
                <span className="font-medium">Efficiency:</span>
                <span className="text-green-600" data-testid={`template-efficiency-${template.id}`}>
                  {(template.averageUtilization * 100).toFixed(1)}%
                </span>
              </div>
            )}
          </div>
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Clock className="w-3 h-3" />
              <span data-testid={`template-created-${template.id}`}>
                {format(new Date(template.createdAt), 'MMM dd, yyyy')}
              </span>
            </div>
            {template.usageCount > 0 && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Eye className="w-3 h-3" />
                <span data-testid={`template-usage-${template.id}`}>Used {template.usageCount} times</span>
              </div>
            )}
            {template.customerName && (
              <div className="flex items-center gap-2 text-xs">
                <User className="w-3 h-3" />
                <span data-testid={`template-customer-${template.id}`}>{template.customerName}</span>
              </div>
            )}
          </div>
        </div>

        {/* Tags */}
        {tags.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center gap-1 text-xs font-medium">
              <Tag className="w-3 h-3" />
              Tags:
            </div>
            <div className="flex flex-wrap gap-1">
              {tags.slice(0, 3).map((tag, index) => (
                <Badge key={index} variant="secondary" className="text-xs" data-testid={`template-tag-${template.id}-${index}`}>
                  {tag}
                </Badge>
              ))}
              {tags.length > 3 && (
                <Badge variant="secondary" className="text-xs">
                  +{tags.length - 3} more
                </Badge>
              )}
            </div>
          </div>
        )}

        {/* Target Design Types */}
        {targetDesignTypes.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center gap-1 text-xs font-medium">
              <Target className="w-3 h-3" />
              Best for:
            </div>
            <div className="flex flex-wrap gap-1">
              {targetDesignTypes.slice(0, 2).map((type, index) => (
                <Badge key={index} variant="outline" className="text-xs" data-testid={`template-target-${template.id}-${index}`}>
                  {type}
                </Badge>
              ))}
              {targetDesignTypes.length > 2 && (
                <Badge variant="outline" className="text-xs">
                  +{targetDesignTypes.length - 2} more
                </Badge>
              )}
            </div>
          </div>
        )}

        <div className="flex gap-2 pt-2">
          <Button 
            size="sm" 
            onClick={handleLoad}
            disabled={isLoading}
            className="flex-1"
            data-testid={`button-load-template-${template.id}`}
          >
            <Download className="w-4 h-4 mr-1" />
            {isLoading ? "Loading..." : "Load Template"}
          </Button>
          <Button 
            size="sm" 
            variant="outline"
            onClick={() => onDelete(template.id)}
            data-testid={`button-delete-template-${template.id}`}
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function SaveTemplateDialog({ 
  currentProject, 
  canvasSettings, 
  placedInstances,
  onSave 
}: {
  currentProject: Project | null;
  canvasSettings: any;
  placedInstances: DesignPlacement[];
  onSave: () => void;
}) {
  const [open, setOpen] = useState(false);
  const { toast } = useToast();
  
  const form = useForm<TemplateFormData>({
    resolver: zodResolver(templateFormSchema),
    defaultValues: {
      category: "custom",
      isPublic: false,
    },
  });

  const saveTemplateMutation = useMutation({
    mutationFn: async (data: TemplateFormData) => {
      if (!currentProject) {
        throw new Error("No project selected");
      }

      const templateData = {
        ...data,
        canvasWidth: canvasSettings.width,
        canvasHeight: canvasSettings.height,
        unit: canvasSettings.unit,
        canvasSettings: canvasSettings,
        designPlacements: placedInstances,
        designCount: placedInstances.length,
        tags: data.tags ? data.tags.split(',').map(tag => tag.trim()).filter(Boolean) : [],
        targetDesignTypes: data.targetDesignTypes ? data.targetDesignTypes.split(',').map(type => type.trim()).filter(Boolean) : [],
        customerName: data.customerName || null,
        description: data.description || null,
      };

      return apiRequest("POST", "/api/templates", templateData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/templates"] });
      setOpen(false);
      form.reset();
      onSave();
      toast({
        title: "Template Saved",
        description: "Layout template has been saved successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to save template. Please try again.",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: TemplateFormData) => {
    saveTemplateMutation.mutate(data);
  };

  if (!currentProject) {
    return (
      <Button disabled data-testid="button-save-template-disabled">
        <Save className="w-4 h-4 mr-2" />
        Save Template
      </Button>
    );
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button disabled={placedInstances.length === 0} data-testid="button-save-template">
          <Save className="w-4 h-4 mr-2" />
          Save Template
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Save Layout Template</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Template Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter template name" {...field} data-testid="input-template-name" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="category"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Category</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-template-category">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="smart">Smart Template</SelectItem>
                        <SelectItem value="customer-specific">Customer Specific</SelectItem>
                        <SelectItem value="standard">Standard Layout</SelectItem>
                        <SelectItem value="custom">Custom Layout</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="Describe when to use this template..." 
                      {...field} 
                      data-testid="textarea-template-description"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="customerName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Customer Name (Optional)</FormLabel>
                    <FormControl>
                      <Input placeholder="For customer-specific templates" {...field} data-testid="input-template-customer" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="isPublic"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                    <div className="space-y-0.5">
                      <FormLabel className="text-base">Public Template</FormLabel>
                      <div className="text-sm text-muted-foreground">
                        Make this template available to all users
                      </div>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        data-testid="switch-template-public"
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="tags"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Tags (comma-separated)</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="e.g., efficient, logos, bulk" 
                        {...field} 
                        data-testid="input-template-tags"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="targetDesignTypes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Best For (comma-separated)</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="e.g., logos, text, graphics" 
                        {...field} 
                        data-testid="input-template-targets"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="bg-muted p-4 rounded-lg">
              <div className="text-sm font-medium mb-2">Template Preview</div>
              <div className="text-sm text-muted-foreground space-y-1">
                <div>Canvas: {canvasSettings.width}×{canvasSettings.height}{canvasSettings.unit}</div>
                <div>Designs: {placedInstances.length} placements</div>
                <div>Current Project: {currentProject.name}</div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-4">
              <Button type="button" variant="outline" onClick={() => setOpen(false)} data-testid="button-cancel-template">
                Cancel
              </Button>
              <Button type="submit" disabled={saveTemplateMutation.isPending} data-testid="button-submit-template">
                {saveTemplateMutation.isPending ? "Saving..." : "Save Template"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

export default function LayoutTemplates({
  currentProject,
  canvasSettings,
  placedInstances,
  onLoadTemplate
}: LayoutTemplatesProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const { toast } = useToast();

  const { data: templates = [], isLoading } = useQuery<LayoutTemplate[]>({
    queryKey: ["/api/templates"],
  });

  const deleteTemplateMutation = useMutation({
    mutationFn: async (id: string) => {
      return apiRequest("DELETE", `/api/templates/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/templates"] });
      toast({
        title: "Template Deleted",
        description: "Layout template has been deleted successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete template. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleLoadTemplate = (template: LayoutTemplate) => {
    onLoadTemplate(template);
    toast({
      title: "Template Loaded",
      description: `"${template.name}" has been applied to your canvas.`,
    });
  };

  const handleDeleteTemplate = (id: string) => {
    deleteTemplateMutation.mutate(id);
  };

  const filteredTemplates = templates.filter((template) => {
    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      const matchesName = template.name.toLowerCase().includes(query);
      const matchesDescription = template.description?.toLowerCase().includes(query);
      const matchesCustomer = template.customerName?.toLowerCase().includes(query);
      const matchesTags = Array.isArray(template.tags) && 
        template.tags.some((tag: string) => tag.toLowerCase().includes(query));
      if (!matchesName && !matchesDescription && !matchesCustomer && !matchesTags) return false;
    }

    // Category filter
    if (categoryFilter !== "all" && template.category !== categoryFilter) return false;

    return true;
  });

  // Group templates by category for display
  const templatesByCategory = filteredTemplates.reduce((acc, template) => {
    const category = template.category;
    if (!acc[category]) acc[category] = [];
    acc[category].push(template);
    return acc;
  }, {} as Record<string, LayoutTemplate[]>);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold">Layout Templates</h3>
          <SaveTemplateDialog 
            currentProject={currentProject}
            canvasSettings={canvasSettings}
            placedInstances={placedInstances}
            onSave={() => {}}
          />
        </div>
        <div className="text-center py-8">
          <div className="text-muted-foreground">Loading templates...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold" data-testid="heading-layout-templates">Layout Templates</h3>
        <SaveTemplateDialog 
          currentProject={currentProject}
          canvasSettings={canvasSettings}
          placedInstances={placedInstances}
          onSave={() => {}}
        />
      </div>

      {/* Search and Filters */}
      <div className="flex gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
          <Input
            placeholder="Search templates..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
            data-testid="input-search-templates"
          />
        </div>
        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger className="w-48" data-testid="filter-template-category">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            <SelectItem value="smart">Smart Templates</SelectItem>
            <SelectItem value="customer-specific">Customer Specific</SelectItem>
            <SelectItem value="standard">Standard Layouts</SelectItem>
            <SelectItem value="custom">Custom Layouts</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Templates Display */}
      {filteredTemplates.length === 0 ? (
        <div className="text-center py-12">
          <Layout className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-medium mb-2">No Templates Found</h3>
          <p className="text-muted-foreground mb-4" data-testid="text-no-templates">
            {templates.length === 0 
              ? "Create your first template by placing designs on the canvas and clicking 'Save Template'."
              : "No templates match your current search and filter criteria."
            }
          </p>
        </div>
      ) : (
        <Tabs defaultValue="grid" className="space-y-4">
          <TabsList>
            <TabsTrigger value="grid">Grid View</TabsTrigger>
            <TabsTrigger value="categories">By Category</TabsTrigger>
          </TabsList>
          
          <TabsContent value="grid">
            <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredTemplates.map((template) => (
                <TemplateCard
                  key={template.id}
                  template={template}
                  onLoad={handleLoadTemplate}
                  onDelete={handleDeleteTemplate}
                />
              ))}
            </div>
          </TabsContent>
          
          <TabsContent value="categories">
            <div className="space-y-6">
              {Object.entries(templatesByCategory).map(([category, categoryTemplates]) => (
                <div key={category}>
                  <h4 className="font-medium mb-3 flex items-center gap-2">
                    <Folder className="w-4 h-4" />
                    {category.replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase())} ({categoryTemplates.length})
                  </h4>
                  <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
                    {categoryTemplates.map((template) => (
                      <TemplateCard
                        key={template.id}
                        template={template}
                        onLoad={handleLoadTemplate}
                        onDelete={handleDeleteTemplate}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}
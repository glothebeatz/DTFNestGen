import { useState, useRef } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { CloudUpload, Image, Trash2, AlertTriangle } from "lucide-react";
import type { Design } from "@shared/schema";

interface DesignLibraryProps {
  projectId: string | undefined;
  designs: Design[];
  onDesignSelect: (designId: string | null) => void;
  selectedDesignId: string | null;
}

export default function DesignLibrary({ 
  projectId, 
  designs, 
  onDesignSelect, 
  selectedDesignId 
}: DesignLibraryProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragOver, setIsDragOver] = useState(false);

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

      await uploadDesignMutation.mutateAsync(formData);
    }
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

  const handleDeleteDesign = (e: React.MouseEvent, designId: string) => {
    e.stopPropagation();
    deleteDesignMutation.mutate(designId);
  };

  const getDesignIcon = (design: Design) => {
    if (design.width > 200 || design.height > 200) {
      return <AlertTriangle className="w-4 h-4 text-warning" />;
    }
    return <Image className="w-4 h-4 text-primary" />;
  };

  const getDesignStatus = (design: Design) => {
    if (design.width > 200 || design.height > 200) {
      return "Overflow";
    }
    return null;
  };

  return (
    <div className="p-4 flex-1 flex flex-col">
      <h3 className="text-sm font-medium mb-3 text-foreground">Design Library</h3>
      
      {/* Upload Zone */}
      <div 
        className={`
          rounded-lg p-6 text-center mb-4 border-2 border-dashed transition-colors
          ${isDragOver ? 'border-primary bg-primary/5' : 'border-border'}
        `}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        data-testid="upload-zone"
      >
        <CloudUpload className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
        <p className="text-sm text-muted-foreground mb-2">Drag & drop files here</p>
        <p className="text-xs text-muted-foreground mb-3">PNG, JPG, SVG supported</p>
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
      
      {/* Design List */}
      <div className="space-y-2 flex-1 overflow-y-auto">
        {designs.length === 0 ? (
          <div className="text-center text-muted-foreground py-8">
            <Image className="w-12 h-12 mx-auto mb-2 opacity-50" />
            <p className="text-sm">No designs uploaded yet</p>
          </div>
        ) : (
          designs.map((design) => (
            <div
              key={design.id}
              className={`
                bg-muted rounded-md p-3 cursor-pointer transition-colors hover:bg-muted/80
                ${selectedDesignId === design.id ? 'ring-2 ring-primary' : ''}
              `}
              onClick={() => handleDesignClick(design)}
              data-testid={`design-item-${design.id}`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <div className="w-8 h-8 bg-primary/20 rounded border border-primary/30 flex items-center justify-center flex-shrink-0">
                    {getDesignIcon(design)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-foreground truncate" title={design.name}>
                      {design.name}
                    </p>
                    <p className={`text-xs ${getDesignStatus(design) ? 'text-destructive' : 'text-muted-foreground'}`}>
                      {design.width}×{design.height}mm {getDesignStatus(design) && `(${getDesignStatus(design)})`}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1 flex-shrink-0">
                  <span className="text-xs bg-success/20 text-success px-2 py-1 rounded">
                    {design.copies}x
                  </span>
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
          ))
        )}
      </div>
    </div>
  );
}

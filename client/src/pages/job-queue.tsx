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
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Clock, User, Phone, Mail, DollarSign, Calendar, AlertCircle, CheckCircle, XCircle, Loader2 } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Job, Project } from "@shared/schema";
import { format } from "date-fns";

const jobFormSchema = z.object({
  projectId: z.string().min(1, "Project is required"),
  name: z.string().min(1, "Job name is required"),
  customerName: z.string().min(1, "Customer name is required"),
  customerEmail: z.string().email("Valid email is required").optional().or(z.literal("")),
  customerPhone: z.string().optional(),
  priority: z.enum(["low", "normal", "high", "urgent"]),
  jobType: z.enum(["standard", "rush", "bulk", "repeat"]),
  totalDesigns: z.number().min(1, "Must have at least 1 design"),
  totalPieces: z.number().min(1, "Must have at least 1 piece"),
  estimatedMaterialCost: z.number().min(0).optional(),
  estimatedLaborCost: z.number().min(0).optional(),
  sellingPrice: z.number().min(0).optional(),
  dueDate: z.string().optional(),
  notes: z.string().optional(),
  specialInstructions: z.string().optional(),
  assignedOperator: z.string().optional(),
});

type JobFormData = z.infer<typeof jobFormSchema>;

const statusColors = {
  'pending': 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
  'in-progress': 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
  'printing': 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200',
  'finished': 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
  'delivered': 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200',
  'cancelled': 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
};

const priorityColors = {
  'low': 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200',
  'normal': 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
  'high': 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200',
  'urgent': 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
};

const StatusIcon = ({ status }: { status: string }) => {
  switch (status) {
    case 'pending': return <Clock className="w-4 h-4" />;
    case 'in-progress': return <Loader2 className="w-4 h-4 animate-spin" />;
    case 'printing': return <Loader2 className="w-4 h-4 animate-pulse" />;
    case 'finished': return <CheckCircle className="w-4 h-4" />;
    case 'delivered': return <CheckCircle className="w-4 h-4" />;
    case 'cancelled': return <XCircle className="w-4 h-4" />;
    default: return <AlertCircle className="w-4 h-4" />;
  }
};

function JobCard({ job, onUpdateStatus }: { job: Job; onUpdateStatus: (id: string, status: string) => void }) {
  const [isUpdating, setIsUpdating] = useState(false);
  
  const handleStatusChange = async (newStatus: string) => {
    setIsUpdating(true);
    await onUpdateStatus(job.id, newStatus);
    setIsUpdating(false);
  };

  const profit = (job.sellingPrice || 0) - (job.totalCost || 0);
  const profitMargin = job.sellingPrice ? ((profit / job.sellingPrice) * 100) : 0;

  return (
    <Card className="hover:shadow-md transition-shadow" data-testid={`job-card-${job.id}`}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <CardTitle className="text-lg" data-testid={`job-name-${job.id}`}>{job.name}</CardTitle>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <User className="w-4 h-4" />
              <span data-testid={`job-customer-${job.id}`}>{job.customerName}</span>
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <Badge className={priorityColors[job.priority as keyof typeof priorityColors]} data-testid={`job-priority-${job.id}`}>
              {job.priority.toUpperCase()}
            </Badge>
            <Badge className={statusColors[job.status as keyof typeof statusColors]} data-testid={`job-status-${job.id}`}>
              <StatusIcon status={job.status} />
              <span className="ml-1">{job.status.replace('-', ' ').toUpperCase()}</span>
            </Badge>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="font-medium">Designs:</span>
              <span data-testid={`job-designs-${job.id}`}>{job.totalDesigns}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-medium">Pieces:</span>
              <span data-testid={`job-pieces-${job.id}`}>{job.totalPieces}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-medium">Type:</span>
              <span data-testid={`job-type-${job.id}`}>{job.jobType}</span>
            </div>
          </div>
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <DollarSign className="w-4 h-4" />
              <span className="font-medium">Total:</span>
              <span data-testid={`job-cost-${job.id}`}>${(job.totalCost || 0).toFixed(2)}</span>
            </div>
            <div className="flex items-center gap-2">
              <DollarSign className="w-4 h-4" />
              <span className="font-medium">Price:</span>
              <span data-testid={`job-price-${job.id}`}>${(job.sellingPrice || 0).toFixed(2)}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-medium">Profit:</span>
              <span className={profit >= 0 ? "text-green-600" : "text-red-600"} data-testid={`job-profit-${job.id}`}>
                ${profit.toFixed(2)} ({profitMargin.toFixed(1)}%)
              </span>
            </div>
          </div>
        </div>

        {job.customerEmail && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Mail className="w-4 h-4" />
            <span data-testid={`job-email-${job.id}`}>{job.customerEmail}</span>
          </div>
        )}

        {job.customerPhone && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Phone className="w-4 h-4" />
            <span data-testid={`job-phone-${job.id}`}>{job.customerPhone}</span>
          </div>
        )}

        {job.dueDate && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Calendar className="w-4 h-4" />
            <span data-testid={`job-due-date-${job.id}`}>Due: {format(new Date(job.dueDate), 'MMM dd, yyyy')}</span>
          </div>
        )}

        {job.notes && (
          <div className="text-sm">
            <span className="font-medium">Notes:</span>
            <p className="text-muted-foreground mt-1" data-testid={`job-notes-${job.id}`}>{job.notes}</p>
          </div>
        )}

        <div className="flex gap-2 pt-2">
          <Select 
            value={job.status} 
            onValueChange={handleStatusChange}
            disabled={isUpdating}
          >
            <SelectTrigger className="w-full" data-testid={`job-status-select-${job.id}`}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="in-progress">In Progress</SelectItem>
              <SelectItem value="printing">Printing</SelectItem>
              <SelectItem value="finished">Finished</SelectItem>
              <SelectItem value="delivered">Delivered</SelectItem>
              <SelectItem value="cancelled">Cancelled</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </CardContent>
    </Card>
  );
}

function CreateJobDialog() {
  const [open, setOpen] = useState(false);
  
  const form = useForm<JobFormData>({
    resolver: zodResolver(jobFormSchema),
    defaultValues: {
      priority: "normal",
      jobType: "standard",
      totalDesigns: 1,
      totalPieces: 1,
      estimatedMaterialCost: 0,
      estimatedLaborCost: 0,
      sellingPrice: 0,
    },
  });

  const { data: projects } = useQuery<Project[]>({
    queryKey: ["/api/projects"],
  });

  const createJobMutation = useMutation({
    mutationFn: async (data: JobFormData) => {
      const jobData = {
        ...data,
        customerEmail: data.customerEmail || undefined,
        dueDate: data.dueDate ? new Date(data.dueDate).toISOString() : undefined,
        totalCost: (data.estimatedMaterialCost || 0) + (data.estimatedLaborCost || 0),
        profitMargin: data.sellingPrice ? (((data.sellingPrice - ((data.estimatedMaterialCost || 0) + (data.estimatedLaborCost || 0))) / data.sellingPrice) * 100) : 0,
      };
      return apiRequest("POST", "/api/jobs", jobData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/jobs"] });
      setOpen(false);
      form.reset();
    },
  });

  const onSubmit = (data: JobFormData) => {
    createJobMutation.mutate(data);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button data-testid="button-create-job">
          <Plus className="w-4 h-4 mr-2" />
          Create Job
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create New Job</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="projectId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Project</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-project">
                          <SelectValue placeholder="Select project" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {projects?.map((project) => (
                          <SelectItem key={project.id} value={project.id}>
                            {project.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Job Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter job name" {...field} data-testid="input-job-name" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="customerName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Customer Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter customer name" {...field} data-testid="input-customer-name" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="customerEmail"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Customer Email</FormLabel>
                    <FormControl>
                      <Input placeholder="customer@email.com" {...field} data-testid="input-customer-email" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="customerPhone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Customer Phone</FormLabel>
                    <FormControl>
                      <Input placeholder="Phone number" {...field} data-testid="input-customer-phone" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="assignedOperator"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Assigned Operator</FormLabel>
                    <FormControl>
                      <Input placeholder="Operator name" {...field} data-testid="input-assigned-operator" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-4 gap-4">
              <FormField
                control={form.control}
                name="priority"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Priority</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-priority">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="low">Low</SelectItem>
                        <SelectItem value="normal">Normal</SelectItem>
                        <SelectItem value="high">High</SelectItem>
                        <SelectItem value="urgent">Urgent</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="jobType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Job Type</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-job-type">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="standard">Standard</SelectItem>
                        <SelectItem value="rush">Rush</SelectItem>
                        <SelectItem value="bulk">Bulk</SelectItem>
                        <SelectItem value="repeat">Repeat</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="totalDesigns"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Designs</FormLabel>
                    <FormControl>
                      <Input 
                        type="number" 
                        min="1" 
                        {...field} 
                        onChange={(e) => field.onChange(parseInt(e.target.value))}
                        data-testid="input-total-designs"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="totalPieces"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Pieces</FormLabel>
                    <FormControl>
                      <Input 
                        type="number" 
                        min="1" 
                        {...field} 
                        onChange={(e) => field.onChange(parseInt(e.target.value))}
                        data-testid="input-total-pieces"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-3 gap-4">
              <FormField
                control={form.control}
                name="estimatedMaterialCost"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Material Cost ($)</FormLabel>
                    <FormControl>
                      <Input 
                        type="number" 
                        step="0.01" 
                        min="0" 
                        {...field} 
                        onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                        data-testid="input-material-cost"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="estimatedLaborCost"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Labor Cost ($)</FormLabel>
                    <FormControl>
                      <Input 
                        type="number" 
                        step="0.01" 
                        min="0" 
                        {...field} 
                        onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                        data-testid="input-labor-cost"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="sellingPrice"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Selling Price ($)</FormLabel>
                    <FormControl>
                      <Input 
                        type="number" 
                        step="0.01" 
                        min="0" 
                        {...field} 
                        onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                        data-testid="input-selling-price"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="dueDate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Due Date</FormLabel>
                  <FormControl>
                    <Input type="datetime-local" {...field} data-testid="input-due-date" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Notes</FormLabel>
                  <FormControl>
                    <Textarea placeholder="Additional notes..." {...field} data-testid="textarea-notes" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="specialInstructions"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Special Instructions</FormLabel>
                  <FormControl>
                    <Textarea placeholder="Special instructions..." {...field} data-testid="textarea-instructions" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex justify-end gap-2 pt-4">
              <Button type="button" variant="outline" onClick={() => setOpen(false)} data-testid="button-cancel">
                Cancel
              </Button>
              <Button type="submit" disabled={createJobMutation.isPending} data-testid="button-submit-job">
                {createJobMutation.isPending ? "Creating..." : "Create Job"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

export default function JobQueuePage() {
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [priorityFilter, setPriorityFilter] = useState<string>("all");

  const { data: jobs = [], isLoading } = useQuery<Job[]>({
    queryKey: ["/api/jobs"],
  });

  const updateJobStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      return apiRequest("PATCH", `/api/jobs/${id}/status`, { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/jobs"] });
    },
  });

  const handleUpdateStatus = (id: string, status: string) => {
    updateJobStatusMutation.mutate({ id, status });
  };

  const filteredJobs = jobs.filter((job) => {
    if (statusFilter !== "all" && job.status !== statusFilter) return false;
    if (priorityFilter !== "all" && job.priority !== priorityFilter) return false;
    return true;
  });

  // Calculate statistics
  const totalJobs = jobs.length;
  const pendingJobs = jobs.filter(job => job.status === 'pending').length;
  const activeJobs = jobs.filter(job => ['in-progress', 'printing'].includes(job.status)).length;
  const completedJobs = jobs.filter(job => ['finished', 'delivered'].includes(job.status)).length;
  const totalRevenue = jobs.reduce((sum, job) => sum + (job.sellingPrice || 0), 0);
  const totalCosts = jobs.reduce((sum, job) => sum + (job.totalCost || 0), 0);
  const totalProfit = totalRevenue - totalCosts;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin" />
        <span className="ml-2">Loading jobs...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold" data-testid="heading-job-queue">Job Queue Management</h1>
          <p className="text-muted-foreground">Manage production jobs and track workflow status</p>
        </div>
        <CreateJobDialog />
      </div>

      {/* Statistics Dashboard */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold" data-testid="stat-total-jobs">{totalJobs}</div>
            <p className="text-xs text-muted-foreground">Total Jobs</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-yellow-600" data-testid="stat-pending-jobs">{pendingJobs}</div>
            <p className="text-xs text-muted-foreground">Pending</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-blue-600" data-testid="stat-active-jobs">{activeJobs}</div>
            <p className="text-xs text-muted-foreground">Active</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-green-600" data-testid="stat-completed-jobs">{completedJobs}</div>
            <p className="text-xs text-muted-foreground">Completed</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold" data-testid="stat-total-revenue">${totalRevenue.toFixed(0)}</div>
            <p className="text-xs text-muted-foreground">Revenue</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold" data-testid="stat-total-costs">${totalCosts.toFixed(0)}</div>
            <p className="text-xs text-muted-foreground">Costs</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className={`text-2xl font-bold ${totalProfit >= 0 ? 'text-green-600' : 'text-red-600'}`} data-testid="stat-total-profit">
              ${totalProfit.toFixed(0)}
            </div>
            <p className="text-xs text-muted-foreground">Profit</p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex gap-4">
        <div className="flex items-center gap-2">
          <Label htmlFor="status-filter">Status:</Label>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-40" data-testid="filter-status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="in-progress">In Progress</SelectItem>
              <SelectItem value="printing">Printing</SelectItem>
              <SelectItem value="finished">Finished</SelectItem>
              <SelectItem value="delivered">Delivered</SelectItem>
              <SelectItem value="cancelled">Cancelled</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-center gap-2">
          <Label htmlFor="priority-filter">Priority:</Label>
          <Select value={priorityFilter} onValueChange={setPriorityFilter}>
            <SelectTrigger className="w-40" data-testid="filter-priority">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Priorities</SelectItem>
              <SelectItem value="low">Low</SelectItem>
              <SelectItem value="normal">Normal</SelectItem>
              <SelectItem value="high">High</SelectItem>
              <SelectItem value="urgent">Urgent</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Jobs Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
        {filteredJobs.length === 0 ? (
          <div className="col-span-full text-center py-12">
            <p className="text-muted-foreground" data-testid="text-no-jobs">
              {jobs.length === 0 ? "No jobs found. Create your first job!" : "No jobs match the current filters."}
            </p>
          </div>
        ) : (
          filteredJobs.map((job) => (
            <JobCard 
              key={job.id} 
              job={job} 
              onUpdateStatus={handleUpdateStatus}
            />
          ))
        )}
      </div>
    </div>
  );
}
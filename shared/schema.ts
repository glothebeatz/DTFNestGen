import { sql } from "drizzle-orm";
import { pgTable, text, varchar, real, integer, boolean, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  
  // Authentication fields
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  emailVerified: boolean("email_verified").notNull().default(false),
  emailVerificationToken: text("email_verification_token"),
  passwordResetToken: text("password_reset_token"),
  passwordResetTokenExpiry: timestamp("password_reset_token_expiry"),
  
  // Business information
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  companyName: text("company_name").notNull(),
  monthlyDTFVolume: text("monthly_dtf_volume"), // "small", "medium", "large", "enterprise"
  currentChallenges: text("current_challenges"), // Captured during onboarding
  
  // Trial and subscription management
  planType: text("plan_type").notNull().default("trial"), // "trial", "starter", "professional", "enterprise"
  trialStartDate: timestamp("trial_start_date").defaultNow(),
  trialEndDate: timestamp("trial_end_date"),
  subscriptionStatus: text("subscription_status").notNull().default("trial"), // "trial", "active", "cancelled", "past_due"
  
  // Onboarding and usage tracking
  hasCompletedOnboarding: boolean("has_completed_onboarding").notNull().default(false),
  designsProcessed: integer("designs_processed").notNull().default(0),
  materialSavedCm2: real("material_saved_cm2").notNull().default(0),
  moneySavedAmount: real("money_saved_amount").notNull().default(0),
  lastLoginAt: timestamp("last_login_at"),
  
  // Session management
  sessionToken: text("session_token"),
  sessionExpiry: timestamp("session_expiry"),
  
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const projects = pgTable("projects", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  canvasWidth: real("canvas_width").notNull(),
  canvasHeight: real("canvas_height").notNull(),
  unit: text("unit").notNull().default("mm"),
  materialCostPerCm2: real("material_cost_per_cm2").notNull().default(0.05),
  // Canvas settings for save/load functionality
  canvasSettings: jsonb("canvas_settings"), // Complete canvas configuration
  lastSavedAt: timestamp("last_saved_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const designs = pgTable("designs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  projectId: varchar("project_id").references(() => projects.id),
  name: text("name").notNull(),
  filename: text("filename").notNull(),
  width: real("width").notNull(),
  height: real("height").notNull(),
  x: real("x").notNull().default(0), // Legacy - for backward compatibility
  y: real("y").notNull().default(0), // Legacy - for backward compatibility  
  rotation: integer("rotation").notNull().default(0), // Legacy - for backward compatibility
  copies: integer("copies").notNull().default(1), // Legacy - for backward compatibility
  fileData: text("file_data"), // base64 encoded image data
  
  // Advanced Design Library features
  category: text("category").default("uncategorized"), // e.g., "logos", "text", "graphics", "customer-specific"
  tags: jsonb("tags").default([]), // Array of tags for flexible categorization
  customerName: text("customer_name"), // Customer association for business management
  projectType: text("project_type").default("standard"), // e.g., "standard", "rush", "bulk", "repeat"
  version: integer("version").notNull().default(1), // Version tracking for design modifications
  originalDesignId: varchar("original_design_id"), // Reference to original design for versioning
  
  // Analytics and usage tracking
  usageCount: integer("usage_count").notNull().default(0), // How many times this design has been used
  lastUsedAt: timestamp("last_used_at"), // When this design was last used in a layout
  averageQuantity: real("average_quantity").default(1), // Average copies per usage for analytics
  
  // Design metadata for search and analysis
  fileSize: integer("file_size"), // File size in bytes
  colorCount: integer("color_count"), // Estimated number of colors (for ink cost estimation)
  complexity: text("complexity").default("medium"), // "simple", "medium", "complex" for processing estimates
  
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// New table for design placements (instances) - separates designs from their placements
export const designPlacements = pgTable("design_placements", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  projectId: varchar("project_id").references(() => projects.id).notNull(),
  designId: varchar("design_id").references(() => designs.id).notNull(),
  x: real("x").notNull(),
  y: real("y").notNull(),
  width: real("width").notNull(),
  height: real("height").notNull(),
  rotation: integer("rotation").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Job Queue Management System
export const jobs = pgTable("jobs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  projectId: varchar("project_id").references(() => projects.id).notNull(),
  name: text("name").notNull(),
  customerName: text("customer_name").notNull(),
  customerEmail: text("customer_email"),
  customerPhone: text("customer_phone"),
  
  // Job specifications
  priority: text("priority").notNull().default("normal"), // "low", "normal", "high", "urgent"
  status: text("status").notNull().default("pending"), // "pending", "in-progress", "printing", "finished", "delivered", "cancelled"
  jobType: text("job_type").notNull().default("standard"), // "standard", "rush", "bulk", "repeat"
  
  // Production details
  totalDesigns: integer("total_designs").notNull().default(0),
  totalPieces: integer("total_pieces").notNull().default(0),
  estimatedMaterialCost: real("estimated_material_cost").default(0),
  estimatedLaborCost: real("estimated_labor_cost").default(0),
  totalCost: real("total_cost").default(0),
  sellingPrice: real("selling_price").default(0),
  profitMargin: real("profit_margin").default(0),
  
  // Timing
  estimatedDuration: integer("estimated_duration"), // minutes
  dueDate: timestamp("due_date"),
  startedAt: timestamp("started_at"),
  completedAt: timestamp("completed_at"),
  deliveredAt: timestamp("delivered_at"),
  
  // Additional details
  notes: text("notes"),
  specialInstructions: text("special_instructions"),
  assignedOperator: text("assigned_operator"),
  
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// Layout Templates System
export const layoutTemplates = pgTable("layout_templates", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  description: text("description"),
  
  // Template categorization
  category: text("category").notNull().default("custom"), // "smart", "customer-specific", "standard", "custom"
  customerName: text("customer_name"), // For customer-specific templates
  
  // Canvas configuration
  canvasWidth: real("canvas_width").notNull(),
  canvasHeight: real("canvas_height").notNull(),
  unit: text("unit").notNull().default("mm"),
  
  // Template settings and metadata
  canvasSettings: jsonb("canvas_settings"), // Complete canvas configuration
  designPlacements: jsonb("design_placements"), // Stored design placements pattern
  
  // Template analytics and usage
  usageCount: integer("usage_count").notNull().default(0),
  lastUsedAt: timestamp("last_used_at"),
  isPublic: boolean("is_public").notNull().default(false), // Public templates available to all users
  
  // Template optimization data
  averageUtilization: real("average_utilization").default(0), // Average efficiency when using this template
  designCount: integer("design_count").default(0), // Number of designs this template is optimized for
  targetDesignTypes: jsonb("target_design_types").default([]), // Array of design categories this works well with
  
  // Template metadata
  tags: jsonb("tags").default([]), // Tags for organization and search
  createdBy: text("created_by"), // User who created the template
  
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// User registration schema - captures business information during signup
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  emailVerified: true,
  emailVerificationToken: true,
  passwordResetToken: true,
  passwordResetTokenExpiry: true,
  planType: true,
  trialStartDate: true,
  trialEndDate: true,
  subscriptionStatus: true,
  hasCompletedOnboarding: true,
  designsProcessed: true,
  materialSavedCm2: true,
  moneySavedAmount: true,
  lastLoginAt: true,
  sessionToken: true,
  sessionExpiry: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  companyName: z.string().min(1, "Company name is required"),
  monthlyDTFVolume: z.enum(["small", "medium", "large", "enterprise"]).optional(),
  currentChallenges: z.string().optional(),
});

// Login schema - simple email/password
export const loginUserSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

// Password reset schemas
export const requestPasswordResetSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(1, "Reset token is required"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

export const insertProjectSchema = createInsertSchema(projects).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertDesignSchema = createInsertSchema(designs).omit({
  id: true,
  createdAt: true,
}).extend({
  tags: z.array(z.string()).optional().default([]),
});

export const insertDesignPlacementSchema = createInsertSchema(designPlacements).omit({
  id: true,
  createdAt: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type LoginUser = z.infer<typeof loginUserSchema>;
export type RequestPasswordReset = z.infer<typeof requestPasswordResetSchema>;
export type ResetPassword = z.infer<typeof resetPasswordSchema>;
export type User = typeof users.$inferSelect;
export type InsertProject = z.infer<typeof insertProjectSchema>;
export type Project = typeof projects.$inferSelect;
export type InsertDesign = z.infer<typeof insertDesignSchema>;
export type Design = typeof designs.$inferSelect & {
  tags: string[];
};
export type InsertDesignPlacement = z.infer<typeof insertDesignPlacementSchema>;
export type DesignPlacement = typeof designPlacements.$inferSelect;

export const insertJobSchema = createInsertSchema(jobs).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Job update schema for PUT operations - allows partial updates
export const updateJobSchema = insertJobSchema.partial().extend({
  // Prevent updating these system-managed fields
  startedAt: z.never().optional(),
  completedAt: z.never().optional(),
  deliveredAt: z.never().optional(),
}).omit({
  startedAt: true,
  completedAt: true,
  deliveredAt: true,
});

// Job status update schema for PATCH operations with strict validation
export const jobStatusUpdateSchema = z.object({
  status: z.enum(["pending", "in-progress", "printing", "finished", "delivered", "cancelled"], {
    errorMap: () => ({ message: "Status must be one of: pending, in-progress, printing, finished, delivered, cancelled" })
  })
});

export type InsertJob = z.infer<typeof insertJobSchema>;
export type UpdateJob = z.infer<typeof updateJobSchema>;
export type JobStatusUpdate = z.infer<typeof jobStatusUpdateSchema>;
export type Job = typeof jobs.$inferSelect;

export const insertLayoutTemplateSchema = createInsertSchema(layoutTemplates).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  tags: z.array(z.string()).optional().default([]),
  targetDesignTypes: z.array(z.string()).optional().default([]),
});

export type InsertLayoutTemplate = z.infer<typeof insertLayoutTemplateSchema>;
export type LayoutTemplate = typeof layoutTemplates.$inferSelect & {
  tags?: string[] | null;
  targetDesignTypes?: string[] | null;
};

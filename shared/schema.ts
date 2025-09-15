import { sql } from "drizzle-orm";
import { pgTable, text, varchar, real, integer, boolean, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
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

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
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
export type User = typeof users.$inferSelect;
export type InsertProject = z.infer<typeof insertProjectSchema>;
export type Project = typeof projects.$inferSelect;
export type InsertDesign = z.infer<typeof insertDesignSchema>;
export type Design = typeof designs.$inferSelect & {
  tags?: string[] | null;
};
export type InsertDesignPlacement = z.infer<typeof insertDesignPlacementSchema>;
export type DesignPlacement = typeof designPlacements.$inferSelect;

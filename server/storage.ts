import { type User, type InsertUser, type Project, type InsertProject, type Design, type InsertDesign, type DesignPlacement, type InsertDesignPlacement, type Job, type InsertJob, type LayoutTemplate, type InsertLayoutTemplate, users, projects, designs, designPlacements, jobs, layoutTemplates } from "@shared/schema";
import { randomUUID } from "crypto";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { eq, desc } from "drizzle-orm";

export interface IStorage {
  // User authentication methods
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>; // Legacy support
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, user: Partial<User>): Promise<User | undefined>;
  
  // Session management methods
  getUserBySessionToken(token: string): Promise<User | undefined>;
  updateUserSession(id: string, sessionToken: string, sessionExpiry: Date): Promise<User | undefined>;
  clearUserSession(id: string): Promise<boolean>;
  
  // Password reset methods
  setPasswordResetToken(email: string, token: string, expiry: Date): Promise<boolean>;
  getUserByPasswordResetToken(token: string): Promise<User | undefined>;
  clearPasswordResetToken(userId: string): Promise<boolean>;
  
  // Email verification methods
  setEmailVerificationToken(userId: string, token: string): Promise<boolean>;
  verifyUserEmail(token: string): Promise<User | undefined>;
  
  // Project methods
  getProject(id: string): Promise<Project | undefined>;
  getProjects(): Promise<Project[]>;
  createProject(project: InsertProject): Promise<Project>;
  updateProject(id: string, project: Partial<Project>): Promise<Project | undefined>;
  deleteProject(id: string): Promise<boolean>;
  saveProjectState(id: string, canvasSettings: any, placements: InsertDesignPlacement[]): Promise<Project | undefined>;
  
  // Design methods
  getDesign(id: string): Promise<Design | undefined>;
  getDesignsByProject(projectId: string): Promise<Design[]>;
  createDesign(design: InsertDesign): Promise<Design>;
  updateDesign(id: string, design: Partial<Design>): Promise<Design | undefined>;
  deleteDesign(id: string): Promise<boolean>;
  
  // Design placement methods
  getDesignPlacement(id: string): Promise<DesignPlacement | undefined>;
  getDesignPlacementsByProject(projectId: string): Promise<DesignPlacement[]>;
  createDesignPlacement(placement: InsertDesignPlacement): Promise<DesignPlacement>;
  updateDesignPlacement(id: string, placement: Partial<DesignPlacement>): Promise<DesignPlacement | undefined>;
  deleteDesignPlacement(id: string): Promise<boolean>;
  deleteDesignPlacementsByProject(projectId: string): Promise<boolean>;
  
  // Job Queue Management methods
  getJob(id: string): Promise<Job | undefined>;
  getJobs(): Promise<Job[]>;
  getJobsByStatus(status: string): Promise<Job[]>;
  getJobsByPriority(priority: string): Promise<Job[]>;
  createJob(job: InsertJob): Promise<Job>;
  updateJob(id: string, job: Partial<Job>): Promise<Job | undefined>;
  deleteJob(id: string): Promise<boolean>;
  updateJobStatus(id: string, status: string): Promise<Job | undefined>;
  
  // Layout Templates Management methods
  getLayoutTemplate(id: string): Promise<LayoutTemplate | undefined>;
  getLayoutTemplates(): Promise<LayoutTemplate[]>;
  getLayoutTemplatesByCategory(category: string): Promise<LayoutTemplate[]>;
  getLayoutTemplatesByCustomer(customerName: string): Promise<LayoutTemplate[]>;
  getPublicLayoutTemplates(): Promise<LayoutTemplate[]>;
  createLayoutTemplate(template: InsertLayoutTemplate): Promise<LayoutTemplate>;
  updateLayoutTemplate(id: string, template: Partial<LayoutTemplate>): Promise<LayoutTemplate | undefined>;
  deleteLayoutTemplate(id: string): Promise<boolean>;
  updateTemplateUsage(id: string): Promise<LayoutTemplate | undefined>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private projects: Map<string, Project>;
  private designs: Map<string, Design>;
  private designPlacements: Map<string, DesignPlacement>;
  private jobs: Map<string, Job>;
  private layoutTemplates: Map<string, LayoutTemplate>;

  constructor() {
    this.users = new Map();
    this.projects = new Map();
    this.designs = new Map();
    this.designPlacements = new Map();
    this.jobs = new Map();
    this.layoutTemplates = new Map();
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    // Legacy method - now searches by email since schema uses email-based auth
    return Array.from(this.users.values()).find(
      (user) => user.email === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const now = new Date();
    const user: User = { 
      ...insertUser,
      // Convert undefined to null for optional fields to match User type
      monthlyDTFVolume: insertUser.monthlyDTFVolume ?? null,
      currentChallenges: insertUser.currentChallenges ?? null,
      id,
      emailVerified: false,
      emailVerificationToken: null,
      passwordResetToken: null,
      passwordResetTokenExpiry: null,
      planType: "trial",
      trialStartDate: now,
      trialEndDate: new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000), // 14 days trial
      subscriptionStatus: "trial",
      hasCompletedOnboarding: false,
      designsProcessed: 0,
      materialSavedCm2: 0,
      moneySavedAmount: 0,
      lastLoginAt: null,
      sessionToken: null,
      sessionExpiry: null,
      createdAt: now,
      updatedAt: now
    };
    this.users.set(id, user);
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.email === email,
    );
  }

  async updateUser(id: string, updates: Partial<User>): Promise<User | undefined> {
    const existing = this.users.get(id);
    if (!existing) return undefined;
    
    const updated: User = { 
      ...existing, 
      ...updates, 
      updatedAt: new Date()
    };
    this.users.set(id, updated);
    return updated;
  }

  // Session management methods
  async getUserBySessionToken(token: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.sessionToken === token && user.sessionExpiry && user.sessionExpiry > new Date(),
    );
  }

  async updateUserSession(id: string, sessionToken: string, sessionExpiry: Date): Promise<User | undefined> {
    return this.updateUser(id, { sessionToken, sessionExpiry, lastLoginAt: new Date() });
  }

  async clearUserSession(id: string): Promise<boolean> {
    const updated = await this.updateUser(id, { sessionToken: null, sessionExpiry: null });
    return updated !== undefined;
  }

  // Password reset methods
  async setPasswordResetToken(email: string, token: string, expiry: Date): Promise<boolean> {
    const user = await this.getUserByEmail(email);
    if (!user) return false;
    
    const updated = await this.updateUser(user.id, {
      passwordResetToken: token,
      passwordResetTokenExpiry: expiry
    });
    return updated !== undefined;
  }

  async getUserByPasswordResetToken(token: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.passwordResetToken === token && 
                user.passwordResetTokenExpiry && 
                user.passwordResetTokenExpiry > new Date(),
    );
  }

  async clearPasswordResetToken(userId: string): Promise<boolean> {
    const updated = await this.updateUser(userId, {
      passwordResetToken: null,
      passwordResetTokenExpiry: null
    });
    return updated !== undefined;
  }

  // Email verification methods
  async setEmailVerificationToken(userId: string, token: string): Promise<boolean> {
    const updated = await this.updateUser(userId, { emailVerificationToken: token });
    return updated !== undefined;
  }

  async verifyUserEmail(token: string): Promise<User | undefined> {
    const user = Array.from(this.users.values()).find(
      (user) => user.emailVerificationToken === token,
    );
    if (!user) return undefined;
    
    return this.updateUser(user.id, {
      emailVerified: true,
      emailVerificationToken: null
    });
  }

  async getProject(id: string): Promise<Project | undefined> {
    return this.projects.get(id);
  }

  async getProjects(): Promise<Project[]> {
    return Array.from(this.projects.values());
  }

  async createProject(insertProject: InsertProject): Promise<Project> {
    const id = randomUUID();
    const now = new Date();
    const project: Project = { 
      ...insertProject,
      unit: insertProject.unit || "mm",
      materialCostPerCm2: insertProject.materialCostPerCm2 || 0.05,
      canvasSettings: insertProject.canvasSettings || null,
      lastSavedAt: insertProject.lastSavedAt || null,
      id,
      createdAt: now,
      updatedAt: now
    };
    this.projects.set(id, project);
    return project;
  }

  async updateProject(id: string, updates: Partial<Project>): Promise<Project | undefined> {
    const existing = this.projects.get(id);
    if (!existing) return undefined;
    
    const updated: Project = { 
      ...existing, 
      ...updates, 
      updatedAt: new Date()
    };
    this.projects.set(id, updated);
    return updated;
  }

  async deleteProject(id: string): Promise<boolean> {
    return this.projects.delete(id);
  }

  async getDesign(id: string): Promise<Design | undefined> {
    return this.designs.get(id);
  }

  async getDesignsByProject(projectId: string): Promise<Design[]> {
    return Array.from(this.designs.values()).filter(
      (design) => design.projectId === projectId
    );
  }

  async createDesign(insertDesign: InsertDesign): Promise<Design> {
    const id = randomUUID();
    const now = new Date();
    const design: Design = { 
      ...insertDesign,
      x: insertDesign.x ?? 0,
      y: insertDesign.y ?? 0,
      rotation: insertDesign.rotation ?? 0,
      copies: insertDesign.copies ?? 1,
      fileData: insertDesign.fileData ?? null,
      projectId: insertDesign.projectId ?? null,
      customerName: insertDesign.customerName ?? null,
      category: insertDesign.category ?? null,
      projectType: insertDesign.projectType ?? null,
      version: insertDesign.version ?? 1,
      originalDesignId: insertDesign.originalDesignId ?? null,
      usageCount: insertDesign.usageCount ?? 0,
      lastUsedAt: insertDesign.lastUsedAt ?? null,
      averageQuantity: insertDesign.averageQuantity ?? null,
      fileSize: insertDesign.fileSize ?? null,
      colorCount: insertDesign.colorCount ?? null,
      complexity: insertDesign.complexity ?? null,
      tags: Array.isArray(insertDesign.tags) ? insertDesign.tags : [],
      id,
      createdAt: now,
      updatedAt: now
    };
    this.designs.set(id, design);
    return design;
  }

  async updateDesign(id: string, updates: Partial<Design>): Promise<Design | undefined> {
    const existing = this.designs.get(id);
    if (!existing) return undefined;
    
    const updated: Design = { ...existing, ...updates };
    this.designs.set(id, updated);
    return updated;
  }

  async deleteDesign(id: string): Promise<boolean> {
    return this.designs.delete(id);
  }

  async saveProjectState(id: string, canvasSettings: any, placements: InsertDesignPlacement[]): Promise<Project | undefined> {
    const existing = this.projects.get(id);
    if (!existing) return undefined;
    
    // Clear existing placements
    await this.deleteDesignPlacementsByProject(id);
    
    // Save new placements
    for (const placement of placements) {
      await this.createDesignPlacement(placement);
    }
    
    // Update project with canvas settings
    const updated: Project = { 
      ...existing, 
      canvasSettings,
      lastSavedAt: new Date(),
      updatedAt: new Date()
    };
    this.projects.set(id, updated);
    return updated;
  }

  // Design placement methods
  async getDesignPlacement(id: string): Promise<DesignPlacement | undefined> {
    return this.designPlacements.get(id);
  }

  async getDesignPlacementsByProject(projectId: string): Promise<DesignPlacement[]> {
    return Array.from(this.designPlacements.values()).filter(
      (placement) => placement.projectId === projectId
    );
  }

  async createDesignPlacement(insertPlacement: InsertDesignPlacement): Promise<DesignPlacement> {
    const id = randomUUID();
    const placement: DesignPlacement = { 
      ...insertPlacement,
      rotation: insertPlacement.rotation ?? 0,
      id,
      createdAt: new Date()
    };
    this.designPlacements.set(id, placement);
    return placement;
  }

  async updateDesignPlacement(id: string, updates: Partial<DesignPlacement>): Promise<DesignPlacement | undefined> {
    const existing = this.designPlacements.get(id);
    if (!existing) return undefined;
    
    const updated: DesignPlacement = { ...existing, ...updates };
    this.designPlacements.set(id, updated);
    return updated;
  }

  async deleteDesignPlacement(id: string): Promise<boolean> {
    return this.designPlacements.delete(id);
  }

  async deleteDesignPlacementsByProject(projectId: string): Promise<boolean> {
    const placements = await this.getDesignPlacementsByProject(projectId);
    placements.forEach(placement => this.designPlacements.delete(placement.id));
    return true;
  }

  // Job Queue Management methods
  async getJob(id: string): Promise<Job | undefined> {
    return this.jobs.get(id);
  }

  async getJobs(): Promise<Job[]> {
    return Array.from(this.jobs.values()).sort((a, b) => 
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  async getJobsByStatus(status: string): Promise<Job[]> {
    return Array.from(this.jobs.values())
      .filter(job => job.status === status)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async getJobsByPriority(priority: string): Promise<Job[]> {
    return Array.from(this.jobs.values())
      .filter(job => job.priority === priority)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async createJob(insertJob: InsertJob): Promise<Job> {
    const id = randomUUID();
    const now = new Date();
    const job: Job = {
      projectId: insertJob.projectId,
      name: insertJob.name,
      customerName: insertJob.customerName,
      status: insertJob.status ?? "pending",
      priority: insertJob.priority ?? "normal",
      jobType: insertJob.jobType ?? "standard",
      totalDesigns: insertJob.totalDesigns ?? 0,
      totalPieces: insertJob.totalPieces ?? 0,
      customerEmail: insertJob.customerEmail ?? null,
      customerPhone: insertJob.customerPhone ?? null,
      estimatedMaterialCost: insertJob.estimatedMaterialCost ?? null,
      estimatedLaborCost: insertJob.estimatedLaborCost ?? null,
      totalCost: insertJob.totalCost ?? null,
      sellingPrice: insertJob.sellingPrice ?? null,
      profitMargin: insertJob.profitMargin ?? null,
      estimatedDuration: insertJob.estimatedDuration ?? null,
      dueDate: insertJob.dueDate ?? null,
      startedAt: insertJob.startedAt ?? null,
      completedAt: insertJob.completedAt ?? null,
      deliveredAt: insertJob.deliveredAt ?? null,
      notes: insertJob.notes ?? null,
      specialInstructions: insertJob.specialInstructions ?? null,
      assignedOperator: insertJob.assignedOperator ?? null,
      id,
      createdAt: now,
      updatedAt: now
    };
    this.jobs.set(id, job);
    return job;
  }

  async updateJob(id: string, updates: Partial<Job>): Promise<Job | undefined> {
    const existing = this.jobs.get(id);
    if (!existing) return undefined;
    
    const updated: Job = { 
      ...existing, 
      ...updates, 
      updatedAt: new Date()
    };
    this.jobs.set(id, updated);
    return updated;
  }

  async deleteJob(id: string): Promise<boolean> {
    return this.jobs.delete(id);
  }

  async updateJobStatus(id: string, status: string): Promise<Job | undefined> {
    const existing = this.jobs.get(id);
    if (!existing) return undefined;
    
    const updates: Partial<Job> = { status, updatedAt: new Date() };
    
    // Set timestamps based on status
    if (status === 'in-progress' && !existing.startedAt) {
      updates.startedAt = new Date();
    } else if (['finished', 'delivered'].includes(status) && !existing.completedAt) {
      updates.completedAt = new Date();
    } else if (status === 'delivered' && !existing.deliveredAt) {
      updates.deliveredAt = new Date();
    }
    
    const updated: Job = { ...existing, ...updates };
    this.jobs.set(id, updated);
    return updated;
  }

  // Layout Templates Management methods
  async getLayoutTemplate(id: string): Promise<LayoutTemplate | undefined> {
    return this.layoutTemplates.get(id);
  }

  async getLayoutTemplates(): Promise<LayoutTemplate[]> {
    return Array.from(this.layoutTemplates.values())
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async getLayoutTemplatesByCategory(category: string): Promise<LayoutTemplate[]> {
    return Array.from(this.layoutTemplates.values())
      .filter(template => template.category === category)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async getLayoutTemplatesByCustomer(customerName: string): Promise<LayoutTemplate[]> {
    return Array.from(this.layoutTemplates.values())
      .filter(template => template.customerName === customerName)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async getPublicLayoutTemplates(): Promise<LayoutTemplate[]> {
    return Array.from(this.layoutTemplates.values())
      .filter(template => template.isPublic)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async createLayoutTemplate(insertTemplate: InsertLayoutTemplate): Promise<LayoutTemplate> {
    const id = randomUUID();
    const now = new Date();
    const template: LayoutTemplate = {
      ...insertTemplate,
      unit: insertTemplate.unit || "mm", // Ensure unit has a default value
      category: insertTemplate.category || "custom", // Ensure category has a default value
      description: insertTemplate.description || null, // Ensure description has a default value
      canvasSettings: insertTemplate.canvasSettings || null, // Ensure canvasSettings has a default value
      designPlacements: insertTemplate.designPlacements || null, // Ensure designPlacements has a default value
      customerName: insertTemplate.customerName || null, // Ensure customerName has a default value
      lastUsedAt: insertTemplate.lastUsedAt || null, // Ensure lastUsedAt has a default value
      usageCount: insertTemplate.usageCount || 0,
      averageUtilization: insertTemplate.averageUtilization || null, // Ensure averageUtilization has a default value
      designCount: insertTemplate.designCount || null, // Ensure designCount has a default value
      createdBy: insertTemplate.createdBy || null, // Ensure createdBy has a default value
      isPublic: insertTemplate.isPublic !== undefined ? insertTemplate.isPublic : false,
      tags: Array.isArray(insertTemplate.tags) ? insertTemplate.tags : [],
      targetDesignTypes: Array.isArray(insertTemplate.targetDesignTypes) ? insertTemplate.targetDesignTypes : [],
      id,
      createdAt: now,
      updatedAt: now
    };
    this.layoutTemplates.set(id, template);
    return template;
  }

  async updateLayoutTemplate(id: string, updates: Partial<LayoutTemplate>): Promise<LayoutTemplate | undefined> {
    const existing = this.layoutTemplates.get(id);
    if (!existing) return undefined;
    
    const updated: LayoutTemplate = { 
      ...existing, 
      ...updates, 
      updatedAt: new Date()
    };
    this.layoutTemplates.set(id, updated);
    return updated;
  }

  async deleteLayoutTemplate(id: string): Promise<boolean> {
    return this.layoutTemplates.delete(id);
  }

  async updateTemplateUsage(id: string): Promise<LayoutTemplate | undefined> {
    const existing = this.layoutTemplates.get(id);
    if (!existing) return undefined;
    
    const updated: LayoutTemplate = {
      ...existing,
      usageCount: (existing.usageCount || 0) + 1,
      lastUsedAt: new Date(),
      updatedAt: new Date()
    };
    this.layoutTemplates.set(id, updated);
    return updated;
  }
}

// Database connection
const sql = neon(process.env.DATABASE_URL!);
const db = drizzle(sql);

export class PostgreSQLStorage implements IStorage {
  // User methods
  async getUser(id: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.id, id)).limit(1);
    return result[0];
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    // Legacy method - now searches by email since schema uses email-based auth
    const result = await db.select().from(users).where(eq(users.email, username)).limit(1);
    return result[0];
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    // Handle optional field type conversion from undefined to null
    const userData = {
      ...insertUser,
      monthlyDTFVolume: insertUser.monthlyDTFVolume ?? null,
      currentChallenges: insertUser.currentChallenges ?? null
    };
    const result = await db.insert(users).values(userData).returning();
    return result[0];
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.email, email)).limit(1);
    return result[0];
  }

  async updateUser(id: string, updates: Partial<User>): Promise<User | undefined> {
    const result = await db
      .update(users)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    return result[0];
  }

  // Session management methods
  async getUserBySessionToken(token: string): Promise<User | undefined> {
    const result = await db.select().from(users)
      .where(eq(users.sessionToken, token))
      .limit(1);
    const user = result[0];
    if (!user || !user.sessionExpiry || user.sessionExpiry <= new Date()) {
      return undefined;
    }
    return user;
  }

  async updateUserSession(id: string, sessionToken: string, sessionExpiry: Date): Promise<User | undefined> {
    return this.updateUser(id, { sessionToken, sessionExpiry, lastLoginAt: new Date() });
  }

  async clearUserSession(id: string): Promise<boolean> {
    const updated = await this.updateUser(id, { sessionToken: null, sessionExpiry: null });
    return updated !== undefined;
  }

  // Password reset methods
  async setPasswordResetToken(email: string, token: string, expiry: Date): Promise<boolean> {
    const user = await this.getUserByEmail(email);
    if (!user) return false;
    
    const updated = await this.updateUser(user.id, {
      passwordResetToken: token,
      passwordResetTokenExpiry: expiry
    });
    return updated !== undefined;
  }

  async getUserByPasswordResetToken(token: string): Promise<User | undefined> {
    const result = await db.select().from(users)
      .where(eq(users.passwordResetToken, token))
      .limit(1);
    const user = result[0];
    if (!user || !user.passwordResetTokenExpiry || user.passwordResetTokenExpiry <= new Date()) {
      return undefined;
    }
    return user;
  }

  async clearPasswordResetToken(userId: string): Promise<boolean> {
    const updated = await this.updateUser(userId, {
      passwordResetToken: null,
      passwordResetTokenExpiry: null
    });
    return updated !== undefined;
  }

  // Email verification methods
  async setEmailVerificationToken(userId: string, token: string): Promise<boolean> {
    const updated = await this.updateUser(userId, { emailVerificationToken: token });
    return updated !== undefined;
  }

  async verifyUserEmail(token: string): Promise<User | undefined> {
    const result = await db.select().from(users)
      .where(eq(users.emailVerificationToken, token))
      .limit(1);
    const user = result[0];
    if (!user) return undefined;
    
    return this.updateUser(user.id, {
      emailVerified: true,
      emailVerificationToken: null
    });
  }

  // Project methods
  async getProject(id: string): Promise<Project | undefined> {
    const result = await db.select().from(projects).where(eq(projects.id, id)).limit(1);
    return result[0];
  }

  async getProjects(): Promise<Project[]> {
    return await db.select().from(projects);
  }

  async createProject(insertProject: InsertProject): Promise<Project> {
    const result = await db.insert(projects).values(insertProject).returning();
    return result[0];
  }

  async updateProject(id: string, updates: Partial<Project>): Promise<Project | undefined> {
    const result = await db
      .update(projects)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(projects.id, id))
      .returning();
    return result[0];
  }

  async deleteProject(id: string): Promise<boolean> {
    // First delete all associated design placements
    await db.delete(designPlacements).where(eq(designPlacements.projectId, id));
    // Then delete all associated designs
    await db.delete(designs).where(eq(designs.projectId, id));
    // Finally delete the project
    const result = await db.delete(projects).where(eq(projects.id, id)).returning();
    return result.length > 0;
  }

  // Design methods
  async getDesign(id: string): Promise<Design | undefined> {
    const result = await db.select().from(designs).where(eq(designs.id, id)).limit(1);
    const design = result[0];
    if (!design) return undefined;
    return {
      ...design,
      tags: Array.isArray(design.tags) ? design.tags as string[] : []
    };
  }

  async getDesignsByProject(projectId: string): Promise<Design[]> {
    const results = await db.select().from(designs).where(eq(designs.projectId, projectId));
    return results.map(design => ({
      ...design,
      tags: Array.isArray(design.tags) ? design.tags as string[] : []
    }));
  }

  async createDesign(insertDesign: InsertDesign): Promise<Design> {
    const result = await db.insert(designs).values(insertDesign).returning();
    const design = result[0];
    return {
      ...design,
      tags: Array.isArray(design.tags) ? design.tags as string[] : []
    };
  }

  async updateDesign(id: string, updates: Partial<Design>): Promise<Design | undefined> {
    const result = await db
      .update(designs)
      .set(updates)
      .where(eq(designs.id, id))
      .returning();
    const design = result[0];
    if (!design) return undefined;
    return {
      ...design,
      tags: Array.isArray(design.tags) ? design.tags as string[] : []
    };
  }

  async deleteDesign(id: string): Promise<boolean> {
    // First delete all associated design placements
    await db.delete(designPlacements).where(eq(designPlacements.designId, id));
    // Then delete the design
    const result = await db.delete(designs).where(eq(designs.id, id)).returning();
    return result.length > 0;
  }

  async saveProjectState(id: string, canvasSettings: any, placements: InsertDesignPlacement[]): Promise<Project | undefined> {
    // Clear existing placements
    await this.deleteDesignPlacementsByProject(id);
    
    // Save new placements
    if (placements.length > 0) {
      await db.insert(designPlacements).values(placements);
    }
    
    // Update project with canvas settings
    const result = await db
      .update(projects)
      .set({ 
        canvasSettings: canvasSettings,
        lastSavedAt: new Date(),
        updatedAt: new Date() 
      })
      .where(eq(projects.id, id))
      .returning();
    return result[0];
  }

  // Design placement methods
  async getDesignPlacement(id: string): Promise<DesignPlacement | undefined> {
    const result = await db.select().from(designPlacements).where(eq(designPlacements.id, id)).limit(1);
    return result[0];
  }

  async getDesignPlacementsByProject(projectId: string): Promise<DesignPlacement[]> {
    return await db.select().from(designPlacements).where(eq(designPlacements.projectId, projectId));
  }

  async createDesignPlacement(insertPlacement: InsertDesignPlacement): Promise<DesignPlacement> {
    const result = await db.insert(designPlacements).values(insertPlacement).returning();
    return result[0];
  }

  async updateDesignPlacement(id: string, updates: Partial<DesignPlacement>): Promise<DesignPlacement | undefined> {
    const result = await db
      .update(designPlacements)
      .set(updates)
      .where(eq(designPlacements.id, id))
      .returning();
    return result[0];
  }

  async deleteDesignPlacement(id: string): Promise<boolean> {
    const result = await db.delete(designPlacements).where(eq(designPlacements.id, id)).returning();
    return result.length > 0;
  }

  async deleteDesignPlacementsByProject(projectId: string): Promise<boolean> {
    await db.delete(designPlacements).where(eq(designPlacements.projectId, projectId));
    return true;
  }

  // Job Queue Management methods
  async getJob(id: string): Promise<Job | undefined> {
    const result = await db.select().from(jobs).where(eq(jobs.id, id)).limit(1);
    return result[0];
  }

  async getJobs(): Promise<Job[]> {
    return await db.select().from(jobs).orderBy(desc(jobs.createdAt));
  }

  async getJobsByStatus(status: string): Promise<Job[]> {
    return await db.select().from(jobs)
      .where(eq(jobs.status, status))
      .orderBy(desc(jobs.createdAt));
  }

  async getJobsByPriority(priority: string): Promise<Job[]> {
    return await db.select().from(jobs)
      .where(eq(jobs.priority, priority))
      .orderBy(desc(jobs.createdAt));
  }

  async createJob(insertJob: InsertJob): Promise<Job> {
    const result = await db.insert(jobs).values(insertJob).returning();
    return result[0];
  }

  async updateJob(id: string, updates: Partial<Job>): Promise<Job | undefined> {
    const result = await db
      .update(jobs)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(jobs.id, id))
      .returning();
    return result[0];
  }

  async deleteJob(id: string): Promise<boolean> {
    const result = await db.delete(jobs).where(eq(jobs.id, id)).returning();
    return result.length > 0;
  }

  async updateJobStatus(id: string, status: string): Promise<Job | undefined> {
    const updates: any = { status, updatedAt: new Date() };
    
    // Set timestamps based on status
    if (status === 'in-progress') {
      updates.startedAt = new Date();
    } else if (['finished', 'delivered'].includes(status)) {
      updates.completedAt = new Date();
    }
    if (status === 'delivered') {
      updates.deliveredAt = new Date();
    }
    
    const result = await db
      .update(jobs)
      .set(updates)
      .where(eq(jobs.id, id))
      .returning();
    return result[0];
  }

  // Layout Templates Management methods
  async getLayoutTemplate(id: string): Promise<LayoutTemplate | undefined> {
    const result = await db.select().from(layoutTemplates).where(eq(layoutTemplates.id, id)).limit(1);
    const template = result[0];
    if (!template) return undefined;
    return {
      ...template,
      tags: Array.isArray(template.tags) ? template.tags as string[] : [],
      targetDesignTypes: Array.isArray(template.targetDesignTypes) ? template.targetDesignTypes as string[] : []
    };
  }

  async getLayoutTemplates(): Promise<LayoutTemplate[]> {
    const results = await db.select().from(layoutTemplates).orderBy(desc(layoutTemplates.createdAt));
    return results.map(template => ({
      ...template,
      tags: Array.isArray(template.tags) ? template.tags as string[] : [],
      targetDesignTypes: Array.isArray(template.targetDesignTypes) ? template.targetDesignTypes as string[] : []
    }));
  }

  async getLayoutTemplatesByCategory(category: string): Promise<LayoutTemplate[]> {
    const results = await db.select().from(layoutTemplates)
      .where(eq(layoutTemplates.category, category))
      .orderBy(desc(layoutTemplates.createdAt));
    return results.map(template => ({
      ...template,
      tags: Array.isArray(template.tags) ? template.tags as string[] : [],
      targetDesignTypes: Array.isArray(template.targetDesignTypes) ? template.targetDesignTypes as string[] : []
    }));
  }

  async getLayoutTemplatesByCustomer(customerName: string): Promise<LayoutTemplate[]> {
    const results = await db.select().from(layoutTemplates)
      .where(eq(layoutTemplates.customerName, customerName))
      .orderBy(desc(layoutTemplates.createdAt));
    return results.map(template => ({
      ...template,
      tags: Array.isArray(template.tags) ? template.tags as string[] : [],
      targetDesignTypes: Array.isArray(template.targetDesignTypes) ? template.targetDesignTypes as string[] : []
    }));
  }

  async getPublicLayoutTemplates(): Promise<LayoutTemplate[]> {
    const results = await db.select().from(layoutTemplates)
      .where(eq(layoutTemplates.isPublic, true))
      .orderBy(desc(layoutTemplates.createdAt));
    return results.map(template => ({
      ...template,
      tags: Array.isArray(template.tags) ? template.tags as string[] : [],
      targetDesignTypes: Array.isArray(template.targetDesignTypes) ? template.targetDesignTypes as string[] : []
    }));
  }

  async createLayoutTemplate(insertTemplate: InsertLayoutTemplate): Promise<LayoutTemplate> {
    const result = await db.insert(layoutTemplates).values(insertTemplate).returning();
    const template = result[0];
    return {
      ...template,
      tags: Array.isArray(template.tags) ? template.tags as string[] : [],
      targetDesignTypes: Array.isArray(template.targetDesignTypes) ? template.targetDesignTypes as string[] : []
    };
  }

  async updateLayoutTemplate(id: string, updates: Partial<LayoutTemplate>): Promise<LayoutTemplate | undefined> {
    const result = await db
      .update(layoutTemplates)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(layoutTemplates.id, id))
      .returning();
    const template = result[0];
    if (!template) return undefined;
    return {
      ...template,
      tags: Array.isArray(template.tags) ? template.tags as string[] : [],
      targetDesignTypes: Array.isArray(template.targetDesignTypes) ? template.targetDesignTypes as string[] : []
    };
  }

  async deleteLayoutTemplate(id: string): Promise<boolean> {
    const result = await db.delete(layoutTemplates).where(eq(layoutTemplates.id, id)).returning();
    return result.length > 0;
  }

  async updateTemplateUsage(id: string): Promise<LayoutTemplate | undefined> {
    // First get the current template
    const current = await this.getLayoutTemplate(id);
    if (!current) return undefined;
    
    // Update with incremented usage count
    const result = await db
      .update(layoutTemplates)
      .set({ 
        usageCount: (current.usageCount || 0) + 1,
        lastUsedAt: new Date(),
        updatedAt: new Date() 
      })
      .where(eq(layoutTemplates.id, id))
      .returning();
    const template = result[0];
    if (!template) return undefined;
    return {
      ...template,
      tags: Array.isArray(template.tags) ? template.tags as string[] : [],
      targetDesignTypes: Array.isArray(template.targetDesignTypes) ? template.targetDesignTypes as string[] : []
    };
  }
}

// Use PostgreSQL storage in production, MemStorage for development if needed
export const storage = new PostgreSQLStorage();

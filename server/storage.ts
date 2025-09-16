import { type User, type InsertUser, type Project, type InsertProject, type Design, type InsertDesign, type DesignPlacement, type InsertDesignPlacement, type Job, type InsertJob, type LayoutTemplate, type InsertLayoutTemplate, users, projects, designs, designPlacements, jobs, layoutTemplates } from "@shared/schema";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { eq, desc } from "drizzle-orm";

// Production PostgreSQL database connection
const sql = neon(process.env.DATABASE_URL!);
export const db = drizzle(sql);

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

    // Clear token and mark as verified
    const verified = await this.updateUser(user.id, {
      emailVerified: true,
      emailVerificationToken: null
    });
    return verified;
  }

  // Project methods
  async getProject(id: string): Promise<Project | undefined> {
    const result = await db.select().from(projects).where(eq(projects.id, id)).limit(1);
    return result[0];
  }

  async getProjects(): Promise<Project[]> {
    return db.select().from(projects).orderBy(desc(projects.createdAt));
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
    // Delete related designs and placements first
    await this.deleteDesignPlacementsByProject(id);
    const designsResult = await db.select().from(designs).where(eq(designs.projectId, id));
    for (const design of designsResult) {
      await this.deleteDesign(design.id);
    }

    const result = await db.delete(projects).where(eq(projects.id, id)).returning();
    return result.length > 0;
  }

  async saveProjectState(id: string, canvasSettings: any, placements: InsertDesignPlacement[]): Promise<Project | undefined> {
    // Update project with save timestamp
    const project = await this.updateProject(id, { lastSavedAt: new Date() });
    
    // Clear existing placements for this project
    await this.deleteDesignPlacementsByProject(id);
    
    // Insert new placements
    if (placements.length > 0) {
      await db.insert(designPlacements).values(placements);
    }
    
    return project;
  }

  // Design methods
  async getDesign(id: string): Promise<Design | undefined> {
    const result = await db.select().from(designs).where(eq(designs.id, id)).limit(1);
    return result[0];
  }

  async getDesignsByProject(projectId: string): Promise<Design[]> {
    return db.select().from(designs).where(eq(designs.projectId, projectId));
  }

  async createDesign(insertDesign: InsertDesign): Promise<Design> {
    const result = await db.insert(designs).values(insertDesign).returning();
    return result[0];
  }

  async updateDesign(id: string, updates: Partial<Design>): Promise<Design | undefined> {
    const result = await db
      .update(designs)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(designs.id, id))
      .returning();
    return result[0];
  }

  async deleteDesign(id: string): Promise<boolean> {
    const result = await db.delete(designs).where(eq(designs.id, id)).returning();
    return result.length > 0;
  }

  // Design placement methods
  async getDesignPlacement(id: string): Promise<DesignPlacement | undefined> {
    const result = await db.select().from(designPlacements).where(eq(designPlacements.id, id)).limit(1);
    return result[0];
  }

  async getDesignPlacementsByProject(projectId: string): Promise<DesignPlacement[]> {
    return db.select().from(designPlacements).where(eq(designPlacements.projectId, projectId));
  }

  async createDesignPlacement(insertPlacement: InsertDesignPlacement): Promise<DesignPlacement> {
    const result = await db.insert(designPlacements).values(insertPlacement).returning();
    return result[0];
  }

  async updateDesignPlacement(id: string, updates: Partial<DesignPlacement>): Promise<DesignPlacement | undefined> {
    const result = await db
      .update(designPlacements)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(designPlacements.id, id))
      .returning();
    return result[0];
  }

  async deleteDesignPlacement(id: string): Promise<boolean> {
    const result = await db.delete(designPlacements).where(eq(designPlacements.id, id)).returning();
    return result.length > 0;
  }

  async deleteDesignPlacementsByProject(projectId: string): Promise<boolean> {
    const result = await db.delete(designPlacements).where(eq(designPlacements.projectId, projectId)).returning();
    return result.length >= 0; // Return true even if no rows deleted
  }

  // Job methods
  async getJob(id: string): Promise<Job | undefined> {
    const result = await db.select().from(jobs).where(eq(jobs.id, id)).limit(1);
    return result[0];
  }

  async getJobs(): Promise<Job[]> {
    return db.select().from(jobs).orderBy(desc(jobs.createdAt));
  }

  async getJobsByStatus(status: string): Promise<Job[]> {
    return db.select().from(jobs).where(eq(jobs.status, status)).orderBy(desc(jobs.createdAt));
  }

  async getJobsByPriority(priority: string): Promise<Job[]> {
    return db.select().from(jobs).where(eq(jobs.priority, priority)).orderBy(desc(jobs.createdAt));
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
    return this.updateJob(id, { status });
  }

  // Layout Template methods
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
    const result = await db.select().from(layoutTemplates).orderBy(desc(layoutTemplates.createdAt));
    return result.map(template => ({
      ...template,
      tags: Array.isArray(template.tags) ? template.tags as string[] : [],
      targetDesignTypes: Array.isArray(template.targetDesignTypes) ? template.targetDesignTypes as string[] : []
    }));
  }

  async getLayoutTemplatesByCategory(category: string): Promise<LayoutTemplate[]> {
    const result = await db.select().from(layoutTemplates)
      .where(eq(layoutTemplates.category, category))
      .orderBy(desc(layoutTemplates.createdAt));
    return result.map(template => ({
      ...template,
      tags: Array.isArray(template.tags) ? template.tags as string[] : [],
      targetDesignTypes: Array.isArray(template.targetDesignTypes) ? template.targetDesignTypes as string[] : []
    }));
  }

  async getLayoutTemplatesByCustomer(customerName: string): Promise<LayoutTemplate[]> {
    const result = await db.select().from(layoutTemplates)
      .where(eq(layoutTemplates.customerName, customerName))
      .orderBy(desc(layoutTemplates.createdAt));
    return result.map(template => ({
      ...template,
      tags: Array.isArray(template.tags) ? template.tags as string[] : [],
      targetDesignTypes: Array.isArray(template.targetDesignTypes) ? template.targetDesignTypes as string[] : []
    }));
  }

  async getPublicLayoutTemplates(): Promise<LayoutTemplate[]> {
    const result = await db.select().from(layoutTemplates)
      .where(eq(layoutTemplates.isPublic, true))
      .orderBy(desc(layoutTemplates.createdAt));
    return result.map(template => ({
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

// Export the storage instance for use throughout the application
export const storage = new PostgreSQLStorage();
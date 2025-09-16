import { type User, type InsertUser, type Project, type InsertProject, type Design, type InsertDesign, type DesignPlacement, type InsertDesignPlacement, type Job, type InsertJob, type LayoutTemplate, type InsertLayoutTemplate, users, projects, designs, designPlacements, jobs, layoutTemplates } from "@shared/schema";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { eq, desc } from "drizzle-orm";
import { DatabaseTable, PaginatedResult, PaginationOptions } from "./types/database";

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
  getProjects(options?: PaginationOptions): Promise<PaginatedResult<Project> | Project[]>;
  createProject(project: InsertProject): Promise<Project>;
  updateProject(id: string, project: Partial<Project>): Promise<Project | undefined>;
  deleteProject(id: string): Promise<boolean>;
  saveProjectState(id: string, canvasSettings: any, placements: InsertDesignPlacement[]): Promise<Project | undefined>;

  // Design methods
  getDesign(id: string): Promise<Design | undefined>;
  getDesignsByProject(projectId: string, options?: PaginationOptions): Promise<PaginatedResult<Design> | Design[]>;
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
  getJobs(options?: PaginationOptions): Promise<PaginatedResult<Job> | Job[]>;
  getJobsByStatus(status: string, options?: PaginationOptions): Promise<PaginatedResult<Job> | Job[]>;
  getJobsByPriority(priority: string, options?: PaginationOptions): Promise<PaginatedResult<Job> | Job[]>;
  createJob(job: InsertJob): Promise<Job>;
  updateJob(id: string, job: Partial<Job>): Promise<Job | undefined>;
  deleteJob(id: string): Promise<boolean>;
  updateJobStatus(id: string, status: string): Promise<Job | undefined>;

  // Layout Templates Management methods
  getLayoutTemplate(id: string): Promise<LayoutTemplate | undefined>;
  getLayoutTemplates(options?: PaginationOptions): Promise<PaginatedResult<LayoutTemplate> | LayoutTemplate[]>;
  getLayoutTemplatesByCategory(category: string, options?: PaginationOptions): Promise<PaginatedResult<LayoutTemplate> | LayoutTemplate[]>;
  getLayoutTemplatesByCustomer(customerName: string, options?: PaginationOptions): Promise<PaginatedResult<LayoutTemplate> | LayoutTemplate[]>;
  getPublicLayoutTemplates(options?: PaginationOptions): Promise<PaginatedResult<LayoutTemplate> | LayoutTemplate[]>;
  createLayoutTemplate(template: InsertLayoutTemplate): Promise<LayoutTemplate>;
  updateLayoutTemplate(id: string, template: Partial<LayoutTemplate>): Promise<LayoutTemplate | undefined>;
  deleteLayoutTemplate(id: string): Promise<boolean>;
  updateTemplateUsage(id: string): Promise<LayoutTemplate | undefined>;
}

export class PostgreSQLStorage implements IStorage {
  // Generic helper methods for common database patterns
  private async getById<T>(table: DatabaseTable, id: string): Promise<T | undefined> {
    const result = await db.select().from(table).where(eq(table.id, id)).limit(1);
    return result[0] as T | undefined;
  }

  private async createEntity<TInsert, TSelect>(table: DatabaseTable, data: TInsert): Promise<TSelect> {
    const result = await db.insert(table).values(data).returning();
    return result[0] as TSelect;
  }

  private async updateEntity<TSelect>(table: DatabaseTable, id: string, updates: Partial<TSelect>): Promise<TSelect | undefined> {
    const result = await db
      .update(table)
      .set(updates)
      .where(eq(table.id, id))
      .returning();
    return result[0] as TSelect | undefined;
  }

  private async updateEntityWithTimestamp<TSelect>(table: DatabaseTable, id: string, updates: Partial<TSelect>): Promise<TSelect | undefined> {
    const result = await db
      .update(table)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(table.id, id))
      .returning();
    return result[0] as TSelect | undefined;
  }

  private async deleteEntity(table: DatabaseTable, id: string): Promise<boolean> {
    const result = await db.delete(table).where(eq(table.id, id)).returning();
    return Array.isArray(result) && result.length > 0;
  }

  private async getAllWithOrder<T>(table: DatabaseTable, orderColumn?: any): Promise<T[]> {
    const query = db.select().from(table);
    return (orderColumn ? query.orderBy(desc(orderColumn)) : query) as Promise<T[]>;
  }

  // Pagination helper
  private async getPaginated<T>(
    table: DatabaseTable,
    options: PaginationOptions,
    orderColumn?: any
  ): Promise<PaginatedResult<T>> {
    const { page, limit, offset } = options;

    const countQuery = db.select({ count: 'count(*)' }).from(table);
    const totalResult = await countQuery;
    const total = parseInt(totalResult[0]?.count as string) || 0;

    const query = db.select().from(table).limit(limit).offset(offset);
    const data = await (orderColumn ? query.orderBy(desc(orderColumn)) : query) as T[];

    return {
      data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit)
    };
  }

  private normalizeLayoutTemplate(template: Record<string, any>): LayoutTemplate {
    return {
      ...template,
      tags: Array.isArray(template.tags) ? template.tags as string[] : [],
      targetDesignTypes: Array.isArray(template.targetDesignTypes) ? template.targetDesignTypes as string[] : []
    } as LayoutTemplate;
  }

  // User methods
  async getUser(id: string): Promise<User | undefined> {
    return this.getById<User>(users, id);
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
    return this.updateEntityWithTimestamp<User>(users, id, updates);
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
    return this.getById<Project>(projects, id);
  }

  async getProjects(options?: PaginationOptions): Promise<PaginatedResult<Project> | Project[]> {
    if (options) {
      return this.getPaginated<Project>(projects, options, projects.createdAt);
    }
    return this.getAllWithOrder<Project>(projects, projects.createdAt);
  }

  async createProject(insertProject: InsertProject): Promise<Project> {
    return this.createEntity<InsertProject, Project>(projects, insertProject);
  }

  async updateProject(id: string, updates: Partial<Project>): Promise<Project | undefined> {
    return this.updateEntityWithTimestamp<Project>(projects, id, updates);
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
    return this.getById<Design>(designs, id);
  }

  async getDesignsByProject(projectId: string, options?: PaginationOptions): Promise<PaginatedResult<Design> | Design[]> {
    if (options) {
      const { page, limit, offset } = options;

      // Get total count
      const countQuery = db.select({ count: 'count(*)' }).from(designs).where(eq(designs.projectId, projectId));
      const totalResult = await countQuery;
      const total = parseInt(totalResult[0]?.count as string) || 0;

      // Get paginated data
      const result = await db.select().from(designs)
        .where(eq(designs.projectId, projectId))
        .limit(limit)
        .offset(offset)
        .orderBy(desc(designs.createdAt));

      const data = result.map(design => ({
        ...design,
        tags: Array.isArray(design.tags) ? design.tags : []
      })) as Design[];

      return {
        data,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
      };
    }

    const result = await db.select().from(designs).where(eq(designs.projectId, projectId));
    return result.map(design => ({
      ...design,
      tags: Array.isArray(design.tags) ? design.tags : []
    })) as Design[];
  }

  async createDesign(insertDesign: InsertDesign): Promise<Design> {
    return this.createEntity<InsertDesign, Design>(designs, insertDesign);
  }

  async updateDesign(id: string, updates: Partial<Design>): Promise<Design | undefined> {
    return this.updateEntityWithTimestamp<Design>(designs, id, updates);
  }

  async deleteDesign(id: string): Promise<boolean> {
    return this.deleteEntity(designs, id);
  }

  // Design placement methods
  async getDesignPlacement(id: string): Promise<DesignPlacement | undefined> {
    return this.getById<DesignPlacement>(designPlacements, id);
  }

  async getDesignPlacementsByProject(projectId: string): Promise<DesignPlacement[]> {
    return db.select().from(designPlacements).where(eq(designPlacements.projectId, projectId));
  }

  async createDesignPlacement(insertPlacement: InsertDesignPlacement): Promise<DesignPlacement> {
    return this.createEntity<InsertDesignPlacement, DesignPlacement>(designPlacements, insertPlacement);
  }

  async updateDesignPlacement(id: string, updates: Partial<DesignPlacement>): Promise<DesignPlacement | undefined> {
    return this.updateEntity<DesignPlacement>(designPlacements, id, updates);
  }

  async deleteDesignPlacement(id: string): Promise<boolean> {
    return this.deleteEntity(designPlacements, id);
  }

  async deleteDesignPlacementsByProject(projectId: string): Promise<boolean> {
    const result = await db.delete(designPlacements).where(eq(designPlacements.projectId, projectId)).returning();
    return result.length > 0; // Return true only if rows were actually deleted
  }

  // Job methods
  async getJob(id: string): Promise<Job | undefined> {
    return this.getById<Job>(jobs, id);
  }

  async getJobs(): Promise<Job[]> {
    return this.getAllWithOrder<Job>(jobs, jobs.createdAt);
  }

  async getJobsByStatus(status: string): Promise<Job[]> {
    return db.select().from(jobs).where(eq(jobs.status, status)).orderBy(desc(jobs.createdAt));
  }

  async getJobsByPriority(priority: string): Promise<Job[]> {
    return db.select().from(jobs).where(eq(jobs.priority, priority)).orderBy(desc(jobs.createdAt));
  }

  async createJob(insertJob: InsertJob): Promise<Job> {
    return this.createEntity<InsertJob, Job>(jobs, insertJob);
  }

  async updateJob(id: string, updates: Partial<Job>): Promise<Job | undefined> {
    return this.updateEntityWithTimestamp<Job>(jobs, id, updates);
  }

  async deleteJob(id: string): Promise<boolean> {
    return this.deleteEntity(jobs, id);
  }

  async updateJobStatus(id: string, status: string): Promise<Job | undefined> {
    return this.updateJob(id, { status });
  }

  // Layout Template methods
  async getLayoutTemplate(id: string): Promise<LayoutTemplate | undefined> {
    const template = await this.getById<any>(layoutTemplates, id);
    if (!template) return undefined;
    return this.normalizeLayoutTemplate(template);
  }

  async getLayoutTemplates(): Promise<LayoutTemplate[]> {
    const result = await this.getAllWithOrder<any>(layoutTemplates, layoutTemplates.createdAt);
    return result.map(template => this.normalizeLayoutTemplate(template));
  }

  async getLayoutTemplatesByCategory(category: string): Promise<LayoutTemplate[]> {
    const result = await db.select().from(layoutTemplates)
      .where(eq(layoutTemplates.category, category))
      .orderBy(desc(layoutTemplates.createdAt));
    return result.map(template => this.normalizeLayoutTemplate(template));
  }

  async getLayoutTemplatesByCustomer(customerName: string): Promise<LayoutTemplate[]> {
    const result = await db.select().from(layoutTemplates)
      .where(eq(layoutTemplates.customerName, customerName))
      .orderBy(desc(layoutTemplates.createdAt));
    return result.map(template => this.normalizeLayoutTemplate(template));
  }

  async getPublicLayoutTemplates(): Promise<LayoutTemplate[]> {
    const result = await db.select().from(layoutTemplates)
      .where(eq(layoutTemplates.isPublic, true))
      .orderBy(desc(layoutTemplates.createdAt));
    return result.map(template => this.normalizeLayoutTemplate(template));
  }

  async createLayoutTemplate(insertTemplate: InsertLayoutTemplate): Promise<LayoutTemplate> {
    const template = await this.createEntity<InsertLayoutTemplate, any>(layoutTemplates, insertTemplate);
    return this.normalizeLayoutTemplate(template);
  }

  async updateLayoutTemplate(id: string, updates: Partial<LayoutTemplate>): Promise<LayoutTemplate | undefined> {
    const template = await this.updateEntityWithTimestamp<any>(layoutTemplates, id, updates);
    if (!template) return undefined;
    return this.normalizeLayoutTemplate(template);
  }

  async deleteLayoutTemplate(id: string): Promise<boolean> {
    return this.deleteEntity(layoutTemplates, id);
  }

  async updateTemplateUsage(id: string): Promise<LayoutTemplate | undefined> {
    // First get the current template
    const current = await this.getLayoutTemplate(id);
    if (!current) return undefined;
    
    // Update with incremented usage count
    const template = await this.updateEntityWithTimestamp<any>(layoutTemplates, id, {
      usageCount: (current.usageCount || 0) + 1,
      lastUsedAt: new Date()
    });
    if (!template) return undefined;
    return this.normalizeLayoutTemplate(template);
  }
}

// Export the storage instance for use throughout the application
export const storage = new PostgreSQLStorage();
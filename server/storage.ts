import { type User, type InsertUser, type Project, type InsertProject, type Design, type InsertDesign, type DesignPlacement, type InsertDesignPlacement, users, projects, designs, designPlacements } from "@shared/schema";
import { randomUUID } from "crypto";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { eq } from "drizzle-orm";

export interface IStorage {
  // User methods
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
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
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private projects: Map<string, Project>;
  private designs: Map<string, Design>;
  private designPlacements: Map<string, DesignPlacement>;

  constructor() {
    this.users = new Map();
    this.projects = new Map();
    this.designs = new Map();
    this.designPlacements = new Map();
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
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
    const design: Design = { 
      ...insertDesign,
      x: insertDesign.x || 0,
      y: insertDesign.y || 0,
      rotation: insertDesign.rotation || 0,
      copies: insertDesign.copies || 1,
      fileData: insertDesign.fileData || null,
      projectId: insertDesign.projectId || null,
      id,
      createdAt: new Date()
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
    const result = await db.select().from(users).where(eq(users.username, username)).limit(1);
    return result[0];
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const result = await db.insert(users).values(insertUser).returning();
    return result[0];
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
    return result[0];
  }

  async getDesignsByProject(projectId: string): Promise<Design[]> {
    return await db.select().from(designs).where(eq(designs.projectId, projectId));
  }

  async createDesign(insertDesign: InsertDesign): Promise<Design> {
    const result = await db.insert(designs).values(insertDesign).returning();
    return result[0];
  }

  async updateDesign(id: string, updates: Partial<Design>): Promise<Design | undefined> {
    const result = await db
      .update(designs)
      .set(updates)
      .where(eq(designs.id, id))
      .returning();
    return result[0];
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
}

// Use PostgreSQL storage in production, MemStorage for development if needed
export const storage = new PostgreSQLStorage();

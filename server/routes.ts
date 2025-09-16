import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertProjectSchema, insertDesignSchema, insertDesignPlacementSchema, insertJobSchema, updateJobSchema, jobStatusUpdateSchema, insertLayoutTemplateSchema, insertUserSchema, loginUserSchema, requestPasswordResetSchema, resetPasswordSchema } from "@shared/schema";
import multer from "multer";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { randomUUID } from "crypto";

const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit
});

// JWT secret for session tokens
const JWT_SECRET = process.env.SESSION_SECRET || "dtf-nesting-secret-key";

// Authentication middleware
const authenticateToken = async (req: any, res: any, next: any) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ message: "Access token required" });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as any;
    const user = await storage.getUserBySessionToken(token);
    
    if (!user) {
      return res.status(401).json({ message: "Invalid or expired session" });
    }
    
    req.user = user;
    next();
  } catch (error) {
    return res.status(403).json({ message: "Invalid token" });
  }
};

export async function registerRoutes(app: Express): Promise<Server> {
  // Authentication routes
  
  // User registration with business information
  app.post("/api/auth/register", async (req, res) => {
    try {
      const validatedData = insertUserSchema.parse(req.body);
      
      // Check if user already exists
      const existingUser = await storage.getUserByEmail(validatedData.email);
      if (existingUser) {
        return res.status(400).json({ message: "Email already registered" });
      }
      
      // Hash password
      const hashedPassword = await bcrypt.hash(validatedData.password, 12);
      
      // Create user with business information
      const user = await storage.createUser({
        ...validatedData,
        password: hashedPassword,
      });
      
      // Generate email verification token
      const verificationToken = randomUUID();
      await storage.setEmailVerificationToken(user.id, verificationToken);
      
      // Create session token
      const sessionToken = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '30d' });
      const sessionExpiry = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 days
      
      await storage.updateUserSession(user.id, sessionToken, sessionExpiry);
      
      // Return user without password and tokens
      const { password, emailVerificationToken, passwordResetToken, sessionToken: token, ...safeUser } = user;
      
      res.status(201).json({
        user: safeUser,
        sessionToken,
        message: "Registration successful! Please verify your email to activate all features."
      });
    } catch (error: any) {
      console.error("Registration error:", error);
      if (error.name === 'ZodError') {
        return res.status(400).json({ message: "Invalid registration data", errors: error.errors });
      }
      res.status(500).json({ message: "Registration failed" });
    }
  });
  
  // User login with email/password
  app.post("/api/auth/login", async (req, res) => {
    try {
      const validatedData = loginUserSchema.parse(req.body);
      
      // Find user by email
      const user = await storage.getUserByEmail(validatedData.email);
      if (!user) {
        return res.status(401).json({ message: "Invalid email or password" });
      }
      
      // Verify password
      const isPasswordValid = await bcrypt.compare(validatedData.password, user.password);
      if (!isPasswordValid) {
        return res.status(401).json({ message: "Invalid email or password" });
      }
      
      // Create session token
      const sessionToken = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '30d' });
      const sessionExpiry = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 days
      
      await storage.updateUserSession(user.id, sessionToken, sessionExpiry);
      
      // Return user without password and tokens
      const { password, emailVerificationToken, passwordResetToken, sessionToken: token, ...safeUser } = user;
      
      res.json({
        user: safeUser,
        sessionToken,
        message: "Login successful"
      });
    } catch (error: any) {
      console.error("Login error:", error);
      if (error.name === 'ZodError') {
        return res.status(400).json({ message: "Invalid login data", errors: error.errors });
      }
      res.status(500).json({ message: "Login failed" });
    }
  });
  
  // Get current user profile
  app.get("/api/auth/me", authenticateToken, async (req: any, res) => {
    try {
      const { password, emailVerificationToken, passwordResetToken, sessionToken, ...safeUser } = req.user;
      res.json(safeUser);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch user profile" });
    }
  });
  
  // Update user profile
  app.put("/api/auth/me", authenticateToken, async (req: any, res) => {
    try {
      const updates = req.body;
      
      // Don't allow updating sensitive fields
      delete updates.id;
      delete updates.password;
      delete updates.emailVerified;
      delete updates.emailVerificationToken;
      delete updates.passwordResetToken;
      delete updates.sessionToken;
      delete updates.createdAt;
      
      const updatedUser = await storage.updateUser(req.user.id, updates);
      if (!updatedUser) {
        return res.status(404).json({ message: "User not found" });
      }
      
      const { password, emailVerificationToken, passwordResetToken, sessionToken, ...safeUser } = updatedUser;
      res.json(safeUser);
    } catch (error) {
      res.status(500).json({ message: "Failed to update profile" });
    }
  });
  
  // Logout
  app.post("/api/auth/logout", authenticateToken, async (req: any, res) => {
    try {
      await storage.clearUserSession(req.user.id);
      res.json({ message: "Logged out successfully" });
    } catch (error) {
      res.status(500).json({ message: "Logout failed" });
    }
  });
  
  // Request password reset
  app.post("/api/auth/reset-password-request", async (req, res) => {
    try {
      const validatedData = requestPasswordResetSchema.parse(req.body);
      
      const user = await storage.getUserByEmail(validatedData.email);
      if (!user) {
        // Don't reveal if email exists
        return res.json({ message: "If the email exists, a reset link has been sent" });
      }
      
      // Generate reset token
      const resetToken = randomUUID();
      const resetExpiry = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
      
      await storage.setPasswordResetToken(validatedData.email, resetToken, resetExpiry);
      
      // In a real app, send email here
      // TODO: Integrate with email service provider
      
      res.json({ message: "If the email exists, a reset link has been sent" });
    } catch (error: any) {
      if (error.name === 'ZodError') {
        return res.status(400).json({ message: "Invalid email format" });
      }
      res.status(500).json({ message: "Password reset request failed" });
    }
  });
  
  // Reset password with token
  app.post("/api/auth/reset-password", async (req, res) => {
    try {
      const validatedData = resetPasswordSchema.parse(req.body);
      
      const user = await storage.getUserByPasswordResetToken(validatedData.token);
      if (!user) {
        return res.status(400).json({ message: "Invalid or expired reset token" });
      }
      
      // Hash new password
      const hashedPassword = await bcrypt.hash(validatedData.password, 12);
      
      // Update password and clear reset token
      await storage.updateUser(user.id, { password: hashedPassword });
      await storage.clearPasswordResetToken(user.id);
      
      res.json({ message: "Password reset successfully" });
    } catch (error: any) {
      if (error.name === 'ZodError') {
        return res.status(400).json({ message: "Invalid reset data", errors: error.errors });
      }
      res.status(500).json({ message: "Password reset failed" });
    }
  });
  
  // Verify email
  app.post("/api/auth/verify-email/:token", async (req, res) => {
    try {
      const { token } = req.params;
      
      const user = await storage.verifyUserEmail(token);
      if (!user) {
        return res.status(400).json({ message: "Invalid or expired verification token" });
      }
      
      res.json({ message: "Email verified successfully" });
    } catch (error) {
      res.status(500).json({ message: "Email verification failed" });
    }
  });

  // Project routes
  app.get("/api/projects", async (req, res) => {
    try {
      const projects = await storage.getProjects();
      res.json(projects);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch projects" });
    }
  });

  app.post("/api/projects", async (req, res) => {
    try {
      const validatedData = insertProjectSchema.parse(req.body);
      const project = await storage.createProject(validatedData);
      res.status(201).json(project);
    } catch (error) {
      res.status(400).json({ message: "Invalid project data" });
    }
  });

  app.get("/api/projects/:id", async (req, res) => {
    try {
      const project = await storage.getProject(req.params.id);
      if (!project) {
        return res.status(404).json({ message: "Project not found" });
      }
      res.json(project);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch project" });
    }
  });

  app.put("/api/projects/:id", async (req, res) => {
    try {
      const project = await storage.updateProject(req.params.id, req.body);
      if (!project) {
        return res.status(404).json({ message: "Project not found" });
      }
      res.json(project);
    } catch (error) {
      res.status(500).json({ message: "Failed to update project" });
    }
  });

  app.delete("/api/projects/:id", async (req, res) => {
    try {
      const deleted = await storage.deleteProject(req.params.id);
      if (!deleted) {
        return res.status(404).json({ message: "Project not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete project" });
    }
  });

  // Design routes
  app.get("/api/projects/:projectId/designs", async (req, res) => {
    try {
      const designs = await storage.getDesignsByProject(req.params.projectId);
      res.json(designs);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch designs" });
    }
  });

  app.post("/api/projects/:projectId/designs", upload.single('file'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }

      // **CRITICAL FIX**: Real image dimension detection
      let actualWidth = 100;
      let actualHeight = 100;

      try {
        const sharp = await import('sharp');
        // Get actual image dimensions using sharp
        const metadata = await sharp.default(req.file.buffer).metadata();
        actualWidth = metadata.width || 100;
        actualHeight = metadata.height || 100;

        // Convert pixels to mm at 300 DPI (production standard)
        const pixelsPerMm = 300 / 25.4; // 300 DPI to mm
        actualWidth = Math.round(actualWidth / pixelsPerMm * 100) / 100;
        actualHeight = Math.round(actualHeight / pixelsPerMm * 100) / 100;
      } catch (imageError) {
        console.warn('Failed to detect image dimensions, using defaults:', imageError);
        // Fallback: use reasonable defaults based on file size for estimation
        const fileSizeKB = req.file.size / 1024;
        if (fileSizeKB > 500) { // Large file likely high resolution
          actualWidth = 150;
          actualHeight = 150;
        }
      }

      const fileData = req.file.buffer.toString('base64');

      // Parse tags from comma-separated string to array
      const parseTags = (tagsString: string | undefined): string[] => {
        if (!tagsString || tagsString.trim() === '') return [];
        return tagsString.split(',')
          .map(tag => tag.trim())
          .filter(tag => tag.length > 0);
      };

      const designData = {
        projectId: req.params.projectId,
        name: req.body.name || req.file.originalname.replace(/\.[^/.]+$/, ""), // Remove extension
        filename: req.file.originalname,
        width: parseFloat(req.body.width) || actualWidth,
        height: parseFloat(req.body.height) || actualHeight,
        x: parseFloat(req.body.x) || 0,
        y: parseFloat(req.body.y) || 0,
        rotation: parseInt(req.body.rotation) || 0,
        copies: parseInt(req.body.copies) || 1,
        fileData: `data:${req.file.mimetype};base64,${fileData}`,
        
        // Advanced Design Library fields
        category: req.body.category || "uncategorized",
        tags: parseTags(req.body.tags),
        customerName: req.body.customerName || null,
        projectType: req.body.projectType || "standard",
        version: 1,
        originalDesignId: null,
        usageCount: 0,
        fileSize: req.file.size || null,
        colorCount: null,
        complexity: req.body.complexity || "medium"
      };

      const validatedData = insertDesignSchema.parse(designData);
      const design = await storage.createDesign(validatedData);
      res.status(201).json(design);
    } catch (error: any) {
      console.error('Design upload error:', error);
      if (error.name === 'ZodError') {
        return res.status(400).json({ message: "Invalid design data", errors: error.errors });
      }
      res.status(500).json({ message: "Upload failed", error: error.message });
    }
  });

  app.put("/api/designs/:id", async (req, res) => {
    try {
      const design = await storage.updateDesign(req.params.id, req.body);
      if (!design) {
        return res.status(404).json({ message: "Design not found" });
      }
      res.json(design);
    } catch (error) {
      res.status(500).json({ message: "Failed to update design" });
    }
  });

  app.delete("/api/designs/:id", async (req, res) => {
    try {
      const deleted = await storage.deleteDesign(req.params.id);
      if (!deleted) {
        return res.status(404).json({ message: "Design not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete design" });
    }
  });

  // Project save/load endpoints
  app.post("/api/projects/:id/save", async (req, res) => {
    try {
      const { canvasSettings, placements } = req.body;
      
      if (!canvasSettings || !Array.isArray(placements)) {
        return res.status(400).json({ message: "Invalid save data - canvasSettings and placements array required" });
      }

      // Get all valid designs for this project to validate placement designIds
      const projectDesigns = await storage.getDesignsByProject(req.params.id);
      const validDesignIds = new Set(projectDesigns.map(design => design.id));

      // Validate placements and ensure designIds belong to this project
      const validatedPlacements = placements.map(placement => {
        // Check if designId belongs to this project
        if (!validDesignIds.has(placement.designId)) {
          throw new Error(`Design ID ${placement.designId} does not belong to project ${req.params.id}`);
        }
        
        return insertDesignPlacementSchema.parse({
          ...placement,
          projectId: req.params.id
        });
      });

      const project = await storage.saveProjectState(req.params.id, canvasSettings, validatedPlacements);
      if (!project) {
        return res.status(404).json({ message: "Project not found" });
      }
      
      res.json({ 
        message: "Project saved successfully", 
        project,
        placementsCount: validatedPlacements.length
      });
    } catch (error) {
      console.error('Save project error:', error);
      if (error instanceof Error && error.message.includes('does not belong to project')) {
        res.status(400).json({ message: error.message });
      } else {
        res.status(500).json({ message: "Failed to save project" });
      }
    }
  });

  app.get("/api/projects/:id/load", async (req, res) => {
    try {
      const project = await storage.getProject(req.params.id);
      if (!project) {
        return res.status(404).json({ message: "Project not found" });
      }

      const designs = await storage.getDesignsByProject(req.params.id);
      const placements = await storage.getDesignPlacementsByProject(req.params.id);

      res.json({
        project,
        designs,
        placements,
        canvasSettings: project.canvasSettings
      });
    } catch (error) {
      console.error('Load project error:', error);
      res.status(500).json({ message: "Failed to load project" });
    }
  });

  // Design placement routes
  app.get("/api/projects/:projectId/placements", async (req, res) => {
    try {
      const placements = await storage.getDesignPlacementsByProject(req.params.projectId);
      res.json(placements);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch design placements" });
    }
  });

  app.post("/api/projects/:projectId/placements", async (req, res) => {
    try {
      const placementData = {
        ...req.body,
        projectId: req.params.projectId
      };
      
      const validatedData = insertDesignPlacementSchema.parse(placementData);
      const placement = await storage.createDesignPlacement(validatedData);
      res.status(201).json(placement);
    } catch (error) {
      res.status(400).json({ message: "Invalid placement data" });
    }
  });

  app.put("/api/placements/:id", async (req, res) => {
    try {
      const placement = await storage.updateDesignPlacement(req.params.id, req.body);
      if (!placement) {
        return res.status(404).json({ message: "Placement not found" });
      }
      res.json(placement);
    } catch (error) {
      res.status(500).json({ message: "Failed to update placement" });
    }
  });

  app.delete("/api/placements/:id", async (req, res) => {
    try {
      const deleted = await storage.deleteDesignPlacement(req.params.id);
      if (!deleted) {
        return res.status(404).json({ message: "Placement not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete placement" });
    }
  });

  const httpServer = createServer(app);
  // Job Queue Management routes
  app.get("/api/jobs", async (req, res) => {
    try {
      const jobs = await storage.getJobs();
      res.json(jobs);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch jobs" });
    }
  });

  app.get("/api/jobs/status/:status", async (req, res) => {
    try {
      const jobs = await storage.getJobsByStatus(req.params.status);
      res.json(jobs);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch jobs by status" });
    }
  });

  app.get("/api/jobs/priority/:priority", async (req, res) => {
    try {
      const jobs = await storage.getJobsByPriority(req.params.priority);
      res.json(jobs);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch jobs by priority" });
    }
  });

  app.post("/api/jobs", async (req, res) => {
    try {
      const validatedData = insertJobSchema.parse(req.body);
      const job = await storage.createJob(validatedData);
      res.status(201).json(job);
    } catch (error) {
      console.error("Error creating job:", error);
      res.status(400).json({ message: "Invalid job data" });
    }
  });

  app.get("/api/jobs/:id", async (req, res) => {
    try {
      const job = await storage.getJob(req.params.id);
      if (!job) {
        return res.status(404).json({ message: "Job not found" });
      }
      res.json(job);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch job" });
    }
  });

  app.put("/api/jobs/:id", async (req, res) => {
    try {
      // Validate the update data using the updateJobSchema
      const validatedData = updateJobSchema.parse(req.body);
      
      // Calculate derived fields if necessary values are provided
      const updates = { ...validatedData };
      if (updates.estimatedMaterialCost !== undefined || updates.estimatedLaborCost !== undefined) {
        const materialCost = updates.estimatedMaterialCost ?? 0;
        const laborCost = updates.estimatedLaborCost ?? 0;
        updates.totalCost = materialCost + laborCost;
        
        if (updates.sellingPrice !== undefined) {
          updates.profitMargin = (updates.sellingPrice || 0) - (updates.totalCost || 0);
        }
      }
      
      const job = await storage.updateJob(req.params.id, updates);
      if (!job) {
        return res.status(404).json({ message: "Job not found" });
      }
      res.json(job);
    } catch (error) {
      if (error instanceof Error && error.name === 'ZodError') {
        res.status(400).json({ message: "Invalid job data", errors: error });
      } else {
        res.status(500).json({ message: "Failed to update job" });
      }
    }
  });

  app.patch("/api/jobs/:id/status", async (req, res) => {
    try {
      // Validate the status update using jobStatusUpdateSchema
      const validatedData = jobStatusUpdateSchema.parse(req.body);
      const { status } = validatedData;
      
      const job = await storage.updateJobStatus(req.params.id, status);
      if (!job) {
        return res.status(404).json({ message: "Job not found" });
      }
      res.json(job);
    } catch (error) {
      if (error instanceof Error && error.name === 'ZodError') {
        res.status(400).json({ message: "Invalid status update data", errors: error });
      } else {
        res.status(500).json({ message: "Failed to update job status" });
      }
    }
  });

  app.delete("/api/jobs/:id", async (req, res) => {
    try {
      const deleted = await storage.deleteJob(req.params.id);
      if (!deleted) {
        return res.status(404).json({ message: "Job not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete job" });
    }
  });

  // Layout Templates Management routes
  app.get("/api/templates", async (req, res) => {
    try {
      const templates = await storage.getLayoutTemplates();
      res.json(templates);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch layout templates" });
    }
  });

  app.get("/api/templates/category/:category", async (req, res) => {
    try {
      const templates = await storage.getLayoutTemplatesByCategory(req.params.category);
      res.json(templates);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch templates by category" });
    }
  });

  app.get("/api/templates/customer/:customerName", async (req, res) => {
    try {
      const templates = await storage.getLayoutTemplatesByCustomer(req.params.customerName);
      res.json(templates);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch customer templates" });
    }
  });

  app.get("/api/templates/public", async (req, res) => {
    try {
      const templates = await storage.getPublicLayoutTemplates();
      res.json(templates);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch public templates" });
    }
  });

  app.post("/api/templates", async (req, res) => {
    try {
      // Parse tags if they come as comma-separated string
      const parseTags = (tagsInput: any): string[] => {
        if (Array.isArray(tagsInput)) {
          return tagsInput.filter(Boolean);
        }
        if (typeof tagsInput === 'string') {
          return tagsInput.split(',').map(tag => tag.trim()).filter(Boolean);
        }
        return [];
      };

      const templateData = {
        ...req.body,
        tags: parseTags(req.body.tags),
        targetDesignTypes: parseTags(req.body.targetDesignTypes),
      };

      const validatedData = insertLayoutTemplateSchema.parse(templateData);
      const template = await storage.createLayoutTemplate(validatedData);
      res.status(201).json(template);
    } catch (error) {
      console.error("Error creating layout template:", error);
      res.status(400).json({ message: "Invalid template data" });
    }
  });

  app.get("/api/templates/:id", async (req, res) => {
    try {
      const template = await storage.getLayoutTemplate(req.params.id);
      if (!template) {
        return res.status(404).json({ message: "Template not found" });
      }
      res.json(template);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch template" });
    }
  });

  app.put("/api/templates/:id", async (req, res) => {
    try {
      const template = await storage.updateLayoutTemplate(req.params.id, req.body);
      if (!template) {
        return res.status(404).json({ message: "Template not found" });
      }
      res.json(template);
    } catch (error) {
      res.status(500).json({ message: "Failed to update template" });
    }
  });

  app.patch("/api/templates/:id/use", async (req, res) => {
    try {
      const template = await storage.updateTemplateUsage(req.params.id);
      if (!template) {
        return res.status(404).json({ message: "Template not found" });
      }
      res.json(template);
    } catch (error) {
      res.status(500).json({ message: "Failed to update template usage" });
    }
  });

  app.delete("/api/templates/:id", async (req, res) => {
    try {
      const deleted = await storage.deleteLayoutTemplate(req.params.id);
      if (!deleted) {
        return res.status(404).json({ message: "Template not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete template" });
    }
  });

  return httpServer;
}

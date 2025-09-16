import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertProjectSchema, insertDesignSchema, insertDesignPlacementSchema, insertJobSchema, updateJobSchema, jobStatusUpdateSchema, insertLayoutTemplateSchema, insertUserSchema, loginUserSchema, requestPasswordResetSchema, resetPasswordSchema, User } from "@shared/schema";
import multer from "multer";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { randomUUID } from "crypto";
import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import { createImageValidator, generateSafeFilename } from "./utils/fileValidation";
import { ErrorHandler } from "./utils/errorHandler";
import { AuthenticatedRequest, FileUploadRequest, JWTPayload, SessionData } from "./types/express";
import { parsePaginationQuery, createPaginationMeta } from "./utils/pagination";
import { fileStorage } from "./utils/fileStorage";

// Configure multer with enhanced security
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE || '10485760'), // 10MB default
    files: 1, // Only allow one file per request
    fieldSize: 1024 * 1024, // 1MB field size limit
  },
  fileFilter: (req, file, cb) => {
    // Basic MIME type check (more thorough validation happens later)
    const allowedMimes = ['image/jpeg', 'image/jpg', 'image/png', 'image/svg+xml', 'image/gif'];
    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error(`Invalid file type: ${file.mimetype}`));
    }
  }
});

// Initialize file validator
const imageValidator = createImageValidator();

// JWT secret for session tokens - MUST be set in production
const JWT_SECRET = process.env.SESSION_SECRET;

if (!JWT_SECRET) {
  throw new Error("SESSION_SECRET environment variable is required");
}

// Session configuration
const PgSession = connectPgSimple(session);

// Authentication middleware
const authenticateUser = async (req: Request, res: Response, next: NextFunction): Promise<void | Response> => {
  // Check for session-based authentication first
  if (req.session?.userId) {
    try {
      const user = await storage.getUser(req.session.userId);
      if (user) {
        req.user = user;
        return next();
      }
    } catch (error) {
      console.error("Session user lookup failed:", error);
    }
  }

  // Fallback to JWT token authentication for API compatibility
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return ErrorHandler.handleAuthError(res, "Authentication required");
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as JWTPayload;
    const user = await storage.getUserBySessionToken(token);

    if (!user) {
      return ErrorHandler.handleAuthError(res, "Invalid or expired session");
    }

    req.user = user;
    next();
  } catch (error) {
    return ErrorHandler.handleAuthError(res, "Invalid token");
  }
};

export async function registerRoutes(app: Express): Promise<Server> {
  // Configure secure sessions
  const sessionConfig = {
    store: new PgSession({
      conString: process.env.DATABASE_URL,
      tableName: 'session',
      createTableIfMissing: true,
    }),
    name: 'dtf.sid',
    secret: JWT_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: process.env.NODE_ENV === 'production',
      httpOnly: true,
      maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
      sameSite: 'strict' as const,
    }
  };

  app.use(session(sessionConfig));

  // Authentication routes
  
  // User registration with business information
  app.post("/api/auth/register", async (req, res) => {
    try {
      const validatedData = insertUserSchema.parse(req.body);
      
      // Check if user already exists
      const existingUser = await storage.getUserByEmail(validatedData.email);
      if (existingUser) {
        return ErrorHandler.sendError(res, "Email already registered", "EMAIL_EXISTS", 409);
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
      
      // Create secure session
      if (req.session) {
        req.session.userId = user.id;
      }

      // Also create JWT token for API compatibility
      const sessionToken = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '30d' });
      const sessionExpiry = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 days

      await storage.updateUserSession(user.id, sessionToken, sessionExpiry);

      // Return user without password and tokens
      const { password, emailVerificationToken, passwordResetToken, sessionToken: token, ...safeUser } = user;

      return ErrorHandler.sendSuccess(
        res,
        { user: safeUser, sessionToken },
        "Registration successful! Please verify your email to activate all features.",
        201
      );
    } catch (error: any) {
      console.error("Registration error:", error);
      return ErrorHandler.handleGenericError(res, error, "Registration failed");
    }
  });
  
  // User login with email/password
  app.post("/api/auth/login", async (req, res) => {
    try {
      const validatedData = loginUserSchema.parse(req.body);
      
      // Find user by email
      const user = await storage.getUserByEmail(validatedData.email);
      if (!user) {
        return ErrorHandler.handleAuthError(res, "Invalid email or password");
      }

      // Verify password
      const isPasswordValid = await bcrypt.compare(validatedData.password, user.password);
      if (!isPasswordValid) {
        return ErrorHandler.handleAuthError(res, "Invalid email or password");
      }
      
      // Create secure session
      if (req.session) {
        req.session.userId = user.id;
      }

      // Also create JWT token for API compatibility
      const sessionToken = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '30d' });
      const sessionExpiry = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 days

      await storage.updateUserSession(user.id, sessionToken, sessionExpiry);

      // Return user without password and tokens
      const { password, emailVerificationToken, passwordResetToken, sessionToken: token, ...safeUser } = user;

      return ErrorHandler.sendSuccess(
        res,
        { user: safeUser, sessionToken },
        "Login successful"
      );
    } catch (error: any) {
      console.error("Login error:", error);
      return ErrorHandler.handleGenericError(res, error, "Login failed");
    }
  });
  
  // Get current user profile
  app.get("/api/auth/me", authenticateUser, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { password, emailVerificationToken, passwordResetToken, sessionToken, ...safeUser } = req.user;
      return ErrorHandler.sendSuccess(res, safeUser);
    } catch (error) {
      return ErrorHandler.handleGenericError(res, error, "Failed to fetch user profile");
    }
  });
  
  // Update user profile
  app.put("/api/auth/me", authenticateUser, async (req: AuthenticatedRequest, res: Response) => {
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
  app.post("/api/auth/logout", authenticateUser, async (req: AuthenticatedRequest, res: Response) => {
    try {
      // Clear session
      if (req.session) {
        req.session.destroy((err: Error | null) => {
          if (err) {
            console.error("Session destruction error:", err);
          }
        });
      }

      // Clear JWT session
      await storage.clearUserSession(req.user.id);

      res.clearCookie('dtf.sid');
      return ErrorHandler.sendSuccess(res, null, "Logged out successfully");
    } catch (error) {
      return ErrorHandler.handleGenericError(res, error, "Logout failed");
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
  app.get("/api/projects", async (req: Request, res: Response) => {
    try {
      const paginationOptions = parsePaginationQuery(req);
      const result = await storage.getProjects(paginationOptions);

      if (paginationOptions && typeof result === 'object' && 'data' in result) {
        // Paginated response
        const meta = createPaginationMeta(result.page, result.limit, result.total);
        return ErrorHandler.sendSuccess(res, result.data, "Projects retrieved successfully", 200, { pagination: meta });
      } else {
        // Non-paginated response
        return ErrorHandler.sendSuccess(res, result, "Projects retrieved successfully");
      }
    } catch (error) {
      return ErrorHandler.handleGenericError(res, error, "Failed to fetch projects");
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
        return ErrorHandler.handleNotFound(res, "Project");
      }
      return ErrorHandler.sendSuccess(res, project);
    } catch (error) {
      return ErrorHandler.handleGenericError(res, error, "Failed to fetch project");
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
  app.get("/api/projects/:projectId/designs", async (req: Request, res: Response) => {
    try {
      const paginationOptions = parsePaginationQuery(req);
      const result = await storage.getDesignsByProject(req.params.projectId, paginationOptions);

      if (paginationOptions && typeof result === 'object' && 'data' in result) {
        // Paginated response
        const meta = createPaginationMeta(result.page, result.limit, result.total);
        return ErrorHandler.sendSuccess(res, result.data, "Designs retrieved successfully", 200, { pagination: meta });
      } else {
        // Non-paginated response
        return ErrorHandler.sendSuccess(res, result, "Designs retrieved successfully");
      }
    } catch (error) {
      return ErrorHandler.handleGenericError(res, error, "Failed to fetch designs");
    }
  });

  app.post("/api/projects/:projectId/designs", upload.single('file'), async (req: FileUploadRequest, res: Response) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          message: "No file uploaded",
          code: "NO_FILE"
        });
      }

      // Comprehensive file validation
      const validationResult = imageValidator.validate(req.file);
      if (!validationResult.isValid) {
        return res.status(400).json({
          message: "File validation failed",
          code: "VALIDATION_FAILED",
          errors: validationResult.errors,
          metadata: validationResult.metadata
        });
      }

      // Generate safe filename
      const safeFilename = generateSafeFilename(req.file.originalname);

      // Real image dimension detection with enhanced error handling
      let actualWidth = 100;
      let actualHeight = 100;
      let imageMetadata: any = {};

      try {
        const sharp = await import('sharp');
        const metadata = await sharp.default(req.file.buffer).metadata();

        if (!metadata.width || !metadata.height) {
          throw new Error('Unable to determine image dimensions');
        }

        actualWidth = metadata.width;
        actualHeight = metadata.height;
        imageMetadata = {
          format: metadata.format,
          space: metadata.space,
          channels: metadata.channels,
          depth: metadata.depth,
          density: metadata.density,
          hasAlpha: metadata.hasAlpha,
        };

        // Convert pixels to mm at 300 DPI (production standard)
        const pixelsPerMm = 300 / 25.4; // 300 DPI to mm
        actualWidth = Math.round(actualWidth / pixelsPerMm * 100) / 100;
        actualHeight = Math.round(actualHeight / pixelsPerMm * 100) / 100;
      } catch (imageError) {
        console.warn('Failed to detect image dimensions:', imageError);

        // Enhanced fallback based on file type and size
        const fileSizeKB = req.file.size / 1024;
        if (req.file.mimetype === 'image/svg+xml') {
          // SVG files don't have inherent dimensions
          actualWidth = 100;
          actualHeight = 100;
        } else if (fileSizeKB > 500) {
          // Large file likely high resolution
          actualWidth = 150;
          actualHeight = 150;
        } else {
          // Small file, conservative estimate
          actualWidth = 50;
          actualHeight = 50;
        }
      }

      // Store file using proper file storage
      const storedFile = await fileStorage.storeFile(req.file, 'designs', {
        originalWidth: actualWidth,
        originalHeight: actualHeight,
        imageMetadata
      });

      // Parse tags from comma-separated string to array
      const parseTags = (tagsString: string | undefined): string[] => {
        if (!tagsString || tagsString.trim() === '') return [];
        return tagsString.split(',')
          .map(tag => tag.trim())
          .filter(tag => tag.length > 0);
      };

      const designData = {
        projectId: req.params.projectId,
        name: req.body.name || storedFile.originalName.replace(/\.[^/.]+$/, ""), // Remove extension
        filename: storedFile.filename,
        width: parseFloat(req.body.width) || actualWidth,
        height: parseFloat(req.body.height) || actualHeight,
        x: parseFloat(req.body.x) || 0,
        y: parseFloat(req.body.y) || 0,
        rotation: parseInt(req.body.rotation) || 0,
        copies: parseInt(req.body.copies) || 1,
        fileData: storedFile.url, // Store URL instead of base64
        
        // Advanced Design Library fields
        category: req.body.category || "uncategorized",
        tags: parseTags(req.body.tags),
        customerName: req.body.customerName || null,
        projectType: req.body.projectType || "standard",
        version: 1,
        originalDesignId: null,
        usageCount: 0,
        fileSize: storedFile.size,
        colorCount: null,
        complexity: req.body.complexity || "medium"
      };

      const validatedData = insertDesignSchema.parse(designData);
      const design = await storage.createDesign(validatedData);
      res.status(201).json(design);
    } catch (error: any) {
      console.error('Design upload error:', error);

      // Handle different types of errors appropriately
      if (error.name === 'ZodError') {
        return res.status(400).json({
          message: "Invalid design data",
          code: "VALIDATION_ERROR",
          errors: error.errors
        });
      }

      if (error.code === 'LIMIT_FILE_SIZE') {
        return res.status(413).json({
          message: "File too large",
          code: "FILE_TOO_LARGE",
          maxSize: parseInt(process.env.MAX_FILE_SIZE || '10485760')
        });
      }

      if (error.code === 'LIMIT_UNEXPECTED_FILE') {
        return res.status(400).json({
          message: "Unexpected file field",
          code: "UNEXPECTED_FILE"
        });
      }

      if (error.message && error.message.includes('Invalid file type')) {
        return res.status(400).json({
          message: error.message,
          code: "INVALID_FILE_TYPE"
        });
      }

      res.status(500).json({
        message: "Upload failed",
        code: "UPLOAD_ERROR",
        error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
      });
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

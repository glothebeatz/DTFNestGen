import * as fs from 'fs/promises';
import { Stats } from 'fs';
import * as path from 'path';
import { randomUUID } from 'crypto';
import { sanitizeFilename } from './fileValidation';

export interface FileStorageOptions {
  uploadDir: string;
  maxFileSize: number;
  allowedMimeTypes: string[];
  preserveOriginalName: boolean;
}

export interface StoredFile {
  id: string;
  originalName: string;
  filename: string;
  path: string;
  size: number;
  mimeType: string;
  url: string;
  metadata?: Record<string, any>;
}

export class FileStorage {
  private options: FileStorageOptions;

  constructor(options: Partial<FileStorageOptions> = {}) {
    this.options = {
      uploadDir: process.env.UPLOAD_DIR || './uploads',
      maxFileSize: parseInt(process.env.MAX_FILE_SIZE || '10485760'), // 10MB
      allowedMimeTypes: [
        'image/jpeg',
        'image/jpg',
        'image/png',
        'image/svg+xml',
        'image/gif'
      ],
      preserveOriginalName: false,
      ...options
    };
  }

  async initialize(): Promise<void> {
    try {
      await fs.access(this.options.uploadDir);
    } catch {
      await fs.mkdir(this.options.uploadDir, { recursive: true });
    }

    // Create subdirectories for organization
    const subdirs = ['images', 'designs', 'temp'];
    for (const subdir of subdirs) {
      const subdirPath = path.join(this.options.uploadDir, subdir);
      try {
        await fs.access(subdirPath);
      } catch {
        await fs.mkdir(subdirPath, { recursive: true });
      }
    }
  }

  async storeFile(
    file: Express.Multer.File,
    category: string = 'images',
    metadata?: Record<string, any>
  ): Promise<StoredFile> {
    await this.initialize();

    // Validate file
    if (!this.options.allowedMimeTypes.includes(file.mimetype)) {
      throw new Error(`File type ${file.mimetype} not allowed`);
    }

    if (file.size > this.options.maxFileSize) {
      throw new Error(`File size ${file.size} exceeds maximum ${this.options.maxFileSize}`);
    }

    // Generate unique filename
    const fileId = randomUUID();
    const extension = path.extname(file.originalname);
    const filename = this.options.preserveOriginalName
      ? `${fileId}_${sanitizeFilename(file.originalname)}`
      : `${fileId}${extension}`;

    const categoryDir = path.join(this.options.uploadDir, category);
    const filePath = path.join(categoryDir, filename);

    // Ensure category directory exists
    try {
      await fs.access(categoryDir);
    } catch {
      await fs.mkdir(categoryDir, { recursive: true });
    }

    // Write file to disk
    await fs.writeFile(filePath, file.buffer);

    // Generate URL (assumes files are served from /uploads)
    const url = `/uploads/${category}/${filename}`;

    const storedFile: StoredFile = {
      id: fileId,
      originalName: file.originalname,
      filename,
      path: filePath,
      size: file.size,
      mimeType: file.mimetype,
      url,
      metadata
    };

    return storedFile;
  }

  async getFile(filePath: string): Promise<Buffer> {
    try {
      return await fs.readFile(filePath);
    } catch (error) {
      throw new Error(`File not found: ${filePath}`);
    }
  }

  async deleteFile(filePath: string): Promise<boolean> {
    try {
      await fs.unlink(filePath);
      return true;
    } catch (error) {
      console.error(`Failed to delete file ${filePath}:`, error);
      return false;
    }
  }

  async moveFile(sourcePath: string, targetPath: string): Promise<void> {
    await fs.rename(sourcePath, targetPath);
  }

  async getFileStats(filePath: string): Promise<Stats> {
    return fs.stat(filePath);
  }

  // Cleanup temporary files older than specified age
  async cleanupTempFiles(maxAgeHours: number = 24): Promise<number> {
    const tempDir = path.join(this.options.uploadDir, 'temp');
    let cleanedCount = 0;

    try {
      const files = await fs.readdir(tempDir);
      const cutoffTime = Date.now() - (maxAgeHours * 60 * 60 * 1000);

      for (const file of files) {
        const filePath = path.join(tempDir, file);
        const stats = await fs.stat(filePath);

        if (stats.mtime.getTime() < cutoffTime) {
          await fs.unlink(filePath);
          cleanedCount++;
        }
      }
    } catch (error) {
      console.error('Error cleaning temp files:', error);
    }

    return cleanedCount;
  }

  // Get storage usage statistics
  async getStorageStats(): Promise<{
    totalFiles: number;
    totalSize: number;
    categories: Record<string, { files: number; size: number }>;
  }> {
    await this.initialize();

    const stats = {
      totalFiles: 0,
      totalSize: 0,
      categories: {} as Record<string, { files: number; size: number }>
    };

    const getDirectoryStats = async (dirPath: string): Promise<{ files: number; size: number }> => {
      let files = 0;
      let size = 0;

      try {
        const entries = await fs.readdir(dirPath, { withFileTypes: true });

        for (const entry of entries) {
          const fullPath = path.join(dirPath, entry.name);

          if (entry.isFile()) {
            const fileStat = await fs.stat(fullPath);
            files++;
            size += fileStat.size;
          }
        }
      } catch (error) {
        // Directory doesn't exist or can't be read
      }

      return { files, size };
    };

    // Check main categories
    const categories = ['images', 'designs', 'temp'];

    for (const category of categories) {
      const categoryPath = path.join(this.options.uploadDir, category);
      const categoryStats = await getDirectoryStats(categoryPath);

      stats.categories[category] = categoryStats;
      stats.totalFiles += categoryStats.files;
      stats.totalSize += categoryStats.size;
    }

    return stats;
  }

  getPublicUrl(storedFile: StoredFile): string {
    return storedFile.url;
  }

  // Convert existing base64 data to file storage
  async migrateFromBase64(
    base64Data: string,
    originalFilename: string,
    mimeType: string,
    category: string = 'images'
  ): Promise<StoredFile> {
    // Remove data URL prefix if present
    const base64Content = base64Data.replace(/^data:[^;]+;base64,/, '');
    const buffer = Buffer.from(base64Content, 'base64');

    // Create a mock multer file object
    const mockFile: Express.Multer.File = {
      fieldname: 'file',
      originalname: originalFilename,
      encoding: '7bit',
      mimetype: mimeType,
      size: buffer.length,
      buffer,
      destination: '',
      filename: '',
      path: '',
      stream: {} as any
    };

    return this.storeFile(mockFile, category);
  }
}

// Default storage instance
export const fileStorage = new FileStorage();
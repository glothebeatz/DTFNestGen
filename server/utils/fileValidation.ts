import { Buffer } from 'buffer';

export interface FileValidationOptions {
  maxSize: number;
  allowedMimeTypes: string[];
  allowedExtensions: string[];
  checkMagicNumbers: boolean;
}

export interface ValidationResult {
  isValid: boolean;
  errors: string[];
  metadata: {
    size: number;
    mimeType: string;
    extension: string;
    detectedMimeType?: string;
  };
}

// Magic number signatures for file type detection
const MAGIC_NUMBERS: { [key: string]: string[] } = {
  'image/jpeg': ['FFD8FF'],
  'image/png': ['89504E47'],
  'image/gif': ['47494638'],
  'image/svg+xml': ['3C737667', '3C3F786D6C'], // <svg or <?xml
  'application/pdf': ['25504446'],
};

export class FileValidator {
  private options: FileValidationOptions;

  constructor(options: FileValidationOptions) {
    this.options = options;
  }

  public validate(file: Express.Multer.File): ValidationResult {
    const errors: string[] = [];
    const metadata = {
      size: file.size,
      mimeType: file.mimetype,
      extension: this.getFileExtension(file.originalname),
    };

    // Check file size
    if (file.size > this.options.maxSize) {
      errors.push(`File size ${file.size} bytes exceeds maximum allowed ${this.options.maxSize} bytes`);
    }

    // Check MIME type
    if (!this.options.allowedMimeTypes.includes(file.mimetype)) {
      errors.push(`MIME type ${file.mimetype} is not allowed. Allowed types: ${this.options.allowedMimeTypes.join(', ')}`);
    }

    // Check file extension
    if (!this.options.allowedExtensions.includes(metadata.extension.toLowerCase())) {
      errors.push(`File extension ${metadata.extension} is not allowed. Allowed extensions: ${this.options.allowedExtensions.join(', ')}`);
    }

    // Check magic numbers if enabled
    if (this.options.checkMagicNumbers && file.buffer) {
      const detectedMimeType = this.detectMimeTypeFromMagicNumber(file.buffer);
      if (detectedMimeType) {
        metadata.detectedMimeType = detectedMimeType;
        if (detectedMimeType !== file.mimetype) {
          errors.push(`File content does not match declared MIME type. Expected: ${file.mimetype}, Detected: ${detectedMimeType}`);
        }
      }
    }

    // Additional security checks
    if (this.containsSuspiciousContent(file)) {
      errors.push('File contains potentially malicious content');
    }

    return {
      isValid: errors.length === 0,
      errors,
      metadata,
    };
  }

  private getFileExtension(filename: string): string {
    const parts = filename.split('.');
    return parts.length > 1 ? `.${parts[parts.length - 1]}` : '';
  }

  private detectMimeTypeFromMagicNumber(buffer: Buffer): string | null {
    const header = buffer.slice(0, 8).toString('hex').toUpperCase();

    for (const [mimeType, signatures] of Object.entries(MAGIC_NUMBERS)) {
      for (const signature of signatures) {
        if (header.startsWith(signature)) {
          return mimeType;
        }
      }
    }

    return null;
  }

  private containsSuspiciousContent(file: Express.Multer.File): boolean {
    if (!file.buffer) return false;

    const content = file.buffer.toString('ascii').toLowerCase();

    // Check for suspicious patterns that might indicate embedded scripts
    const suspiciousPatterns = [
      '<script',
      'javascript:',
      'vbscript:',
      'onload=',
      'onerror=',
      'onclick=',
      'eval(',
      'expression(',
    ];

    return suspiciousPatterns.some(pattern => content.includes(pattern));
  }
}

// Default configuration for image uploads
export const createImageValidator = (): FileValidator => {
  return new FileValidator({
    maxSize: parseInt(process.env.MAX_FILE_SIZE || '10485760'), // 10MB default
    allowedMimeTypes: [
      'image/jpeg',
      'image/jpg',
      'image/png',
      'image/svg+xml',
      'image/gif',
    ],
    allowedExtensions: ['.jpg', '.jpeg', '.png', '.svg', '.gif'],
    checkMagicNumbers: true,
  });
};

// Sanitize filename to prevent directory traversal
export function sanitizeFilename(filename: string): string {
  return filename
    .replace(/[^a-zA-Z0-9._-]/g, '_') // Replace unsafe characters
    .replace(/^\.+/, '') // Remove leading dots
    .substring(0, 100); // Limit length
}

// Generate safe unique filename
export function generateSafeFilename(originalName: string): string {
  const timestamp = Date.now();
  const randomSuffix = Math.random().toString(36).substring(2, 8);
  const extension = originalName.substring(originalName.lastIndexOf('.'));
  const baseName = sanitizeFilename(originalName.substring(0, originalName.lastIndexOf('.')));

  return `${baseName}_${timestamp}_${randomSuffix}${extension}`;
}
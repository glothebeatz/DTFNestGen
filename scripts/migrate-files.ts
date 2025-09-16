#!/usr/bin/env tsx

import { fileStorage } from '../server/utils/fileStorage';
import { storage } from '../server/storage';

/**
 * Migration script to convert existing base64 file data to proper file storage
 */

interface LegacyDesign {
  id: string;
  filename: string;
  fileData?: string;
}

async function migrateDesignFiles() {
  console.log('🔄 Starting file migration from base64 to file storage...');

  try {
    // Get all designs that have base64 data
    const designs = await storage.getDesignsByProject(''); // This will need to be adjusted based on actual implementation

    let migratedCount = 0;
    let skippedCount = 0;
    let errorCount = 0;

    for (const design of designs as any[]) {
      try {
        // Check if fileData looks like base64 (contains data: prefix or is very long)
        if (design.fileData && (
          design.fileData.startsWith('data:') ||
          design.fileData.length > 1000 // Assume URLs are shorter than 1000 chars
        )) {
          console.log(`🔄 Migrating file for design: ${design.name}`);

          // Extract MIME type from data URL or guess from filename
          let mimeType = 'image/jpeg'; // default
          if (design.fileData.startsWith('data:')) {
            const match = design.fileData.match(/data:([^;]+);/);
            if (match) {
              mimeType = match[1];
            }
          } else {
            // Guess from filename extension
            const ext = design.filename.split('.').pop()?.toLowerCase();
            switch (ext) {
              case 'png':
                mimeType = 'image/png';
                break;
              case 'jpg':
              case 'jpeg':
                mimeType = 'image/jpeg';
                break;
              case 'svg':
                mimeType = 'image/svg+xml';
                break;
              case 'gif':
                mimeType = 'image/gif';
                break;
            }
          }

          // Migrate to file storage
          const storedFile = await fileStorage.migrateFromBase64(
            design.fileData,
            design.filename,
            mimeType,
            'designs'
          );

          // Update design record with new URL
          await storage.updateDesign(design.id, {
            fileData: storedFile.url,
            filename: storedFile.filename
          });

          migratedCount++;
          console.log(`✅ Migrated: ${design.name} -> ${storedFile.url}`);
        } else {
          skippedCount++;
          console.log(`⏭️  Skipped: ${design.name} (already migrated or no file data)`);
        }
      } catch (error) {
        errorCount++;
        console.error(`❌ Error migrating ${design.name}:`, error);
      }
    }

    console.log('\n📊 Migration Summary:');
    console.log(`✅ Migrated: ${migratedCount} files`);
    console.log(`⏭️  Skipped: ${skippedCount} files`);
    console.log(`❌ Errors: ${errorCount} files`);

    if (errorCount === 0) {
      console.log('🎉 File migration completed successfully!');
    } else {
      console.log('⚠️  File migration completed with some errors. Please check the logs above.');
    }

  } catch (error) {
    console.error('💥 File migration failed:', error);
    process.exit(1);
  }
}

async function getStorageStats() {
  console.log('📊 Getting storage statistics...');

  try {
    const stats = await fileStorage.getStorageStats();

    console.log('\n📈 Storage Statistics:');
    console.log(`Total Files: ${stats.totalFiles}`);
    console.log(`Total Size: ${(stats.totalSize / 1024 / 1024).toFixed(2)} MB`);
    console.log('\nBy Category:');

    for (const [category, categoryStats] of Object.entries(stats.categories)) {
      console.log(`  ${category}: ${categoryStats.files} files, ${(categoryStats.size / 1024 / 1024).toFixed(2)} MB`);
    }
  } catch (error) {
    console.error('Error getting storage stats:', error);
  }
}

async function cleanupTempFiles() {
  console.log('🧹 Cleaning up temporary files...');

  try {
    const cleanedCount = await fileStorage.cleanupTempFiles(24); // Clean files older than 24 hours
    console.log(`✅ Cleaned up ${cleanedCount} temporary files`);
  } catch (error) {
    console.error('Error cleaning temp files:', error);
  }
}

// Main execution
async function main() {
  const command = process.argv[2];

  switch (command) {
    case 'migrate':
      await migrateDesignFiles();
      break;
    case 'stats':
      await getStorageStats();
      break;
    case 'cleanup':
      await cleanupTempFiles();
      break;
    default:
      console.log('📁 File Storage Management Tool');
      console.log('');
      console.log('Available commands:');
      console.log('  migrate  - Migrate base64 data to file storage');
      console.log('  stats    - Show storage statistics');
      console.log('  cleanup  - Clean up temporary files');
      console.log('');
      console.log('Usage: tsx scripts/migrate-files.ts <command>');
  }
}

if (require.main === module) {
  main();
}

export { migrateDesignFiles, getStorageStats, cleanupTempFiles };
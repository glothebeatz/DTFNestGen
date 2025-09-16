#!/usr/bin/env tsx

import { drizzle } from 'drizzle-orm/neon-http';
import { neon } from '@neondatabase/serverless';
import { migrate } from 'drizzle-orm/neon-http/migrator';
import * as path from 'path';

/**
 * Database setup script
 * Handles migrations, seeding, and database initialization
 */

const DATABASE_URL = process.env.DATABASE_URL;

if (!DATABASE_URL) {
  console.error('❌ DATABASE_URL environment variable is required');
  process.exit(1);
}

const sql = neon(DATABASE_URL);
const db = drizzle(sql);

async function runMigrations() {
  console.log('🚀 Running database migrations...');

  try {
    await migrate(db, {
      migrationsFolder: path.join(process.cwd(), 'migrations')
    });
    console.log('✅ Migrations completed successfully');
  } catch (error) {
    console.error('❌ Migration failed:', error);
    throw error;
  }
}

async function seedDatabase() {
  console.log('🌱 Seeding database with initial data...');

  try {
    // Check if data already exists to avoid duplicate seeding
    const existingUsers = await db.execute({
      sql: 'SELECT COUNT(*) as count FROM users',
      args: []
    });

    const userCount = existingUsers.rows[0]?.count as number || 0;

    if (userCount > 0) {
      console.log('📊 Database already contains data, skipping seed');
      return;
    }

    // Add any seed data here
    console.log('✅ Database seeded successfully');
  } catch (error) {
    console.error('❌ Seeding failed:', error);
    throw error;
  }
}

async function verifyConnection() {
  console.log('🔍 Verifying database connection...');

  try {
    const result = await db.execute({
      sql: 'SELECT NOW() as current_time, version() as db_version',
      args: []
    });

    const row = result.rows[0];
    console.log('✅ Database connection verified');
    console.log(`📅 Current time: ${row?.current_time}`);
    console.log(`🏢 Database version: ${row?.db_version}`);
  } catch (error) {
    console.error('❌ Database connection failed:', error);
    throw error;
  }
}

async function createIndexes() {
  console.log('🔗 Creating database indexes...');

  try {
    // Create indexes for better performance
    const indexes = [
      'CREATE INDEX IF NOT EXISTS idx_users_email ON users(email)',
      'CREATE INDEX IF NOT EXISTS idx_users_session_token ON users(session_token)',
      'CREATE INDEX IF NOT EXISTS idx_designs_project_id ON designs(project_id)',
      'CREATE INDEX IF NOT EXISTS idx_designs_category ON designs(category)',
      'CREATE INDEX IF NOT EXISTS idx_design_placements_project_id ON design_placements(project_id)',
      'CREATE INDEX IF NOT EXISTS idx_jobs_status ON jobs(status)',
      'CREATE INDEX IF NOT EXISTS idx_jobs_priority ON jobs(priority)',
      'CREATE INDEX IF NOT EXISTS idx_jobs_customer_name ON jobs(customer_name)',
      'CREATE INDEX IF NOT EXISTS idx_layout_templates_category ON layout_templates(category)',
      'CREATE INDEX IF NOT EXISTS idx_layout_templates_customer ON layout_templates(customer_name)',
    ];

    for (const indexSql of indexes) {
      await db.execute({ sql: indexSql, args: [] });
    }

    console.log('✅ Indexes created successfully');
  } catch (error) {
    console.error('❌ Index creation failed:', error);
    throw error;
  }
}

async function setupDatabase() {
  try {
    console.log('🎯 Starting database setup...');

    await verifyConnection();
    await runMigrations();
    await createIndexes();
    await seedDatabase();

    console.log('🎉 Database setup completed successfully!');
  } catch (error) {
    console.error('💥 Database setup failed:', error);
    process.exit(1);
  }
}

// Run setup if called directly
if (require.main === module) {
  setupDatabase();
}

export { setupDatabase, runMigrations, seedDatabase, verifyConnection, createIndexes };
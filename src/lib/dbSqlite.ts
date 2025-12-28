import { browser } from '$app/environment';
import Database from 'better-sqlite3';
import { PUBLIC_ENV } from '$env/static/public';
import fs from 'fs';
import path from 'path';

let db: Database.Database | null = null;
let isInitialized = false;

// Schema initialization function
function initializeSchema(database: Database.Database) {
  // Create the user location preferences table
  database.exec(`
    CREATE TABLE IF NOT EXISTS user_location_preferences (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL,
      guide_slug TEXT NOT NULL,
      location_id TEXT NOT NULL,
      is_liked INTEGER NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(email, guide_slug, location_id)
    );
    
    -- Create indexes for better query performance
    CREATE INDEX IF NOT EXISTS idx_user_location_prefs_email 
      ON user_location_preferences(email);
    CREATE INDEX IF NOT EXISTS idx_user_location_prefs_guide_slug 
      ON user_location_preferences(guide_slug);
  `);
  
  console.log('Database schema initialized successfully');
}

export async function getDb() {
  if (browser) {
    throw new Error('Database operations are not available in the browser');
  }

  if (!db) {
    try {
      console.log('Initializing database connection...');
      
      let dbPath;
      
      if (PUBLIC_ENV === 'production') {
        dbPath = "/shared/volumes/a3e3/guides.db";
        // Check if the directory exists, if not create it
        const dbDir = path.dirname(dbPath);
        if (!fs.existsSync(dbDir)) {
          try {
            fs.mkdirSync(dbDir, { recursive: true });
            console.log(`Created directory: ${dbDir}`);
          } catch (dirError) {
            console.error(`Error creating directory ${dbDir}:`, dirError);
          }
        }
      } else {
        dbPath = path.resolve(process.cwd(), 'guides.db');
      }
      
      // Check if existing db file exists
      const dbFileExists = fs.existsSync(dbPath);
      
      // Initialize the database
      db = new Database(dbPath);
      db.pragma('foreign_keys = ON');
      
      // Initialize schema (this is safe to call even if the tables already exist)
      initializeSchema(db);
      
      isInitialized = true;
      console.log('Database initialization complete!');
    } catch (error) {
      console.error('Database initialization error:', error);
      throw error;
    }
  }
  
  return db;
}

export function closeDb() {
  if (db) {
    db.close();
    db = null;
    isInitialized = false;
    console.log('Database connection closed');
  }
}

export function isDbInitialized() {
  return isInitialized;
}

// Helper function to get current timestamp in SQLite format
export function getCurrentTimestamp() {
  return new Date().toISOString();
}

// Helper function to update the updated_at timestamp for a record
export function updateTimestampTrigger(database: Database.Database) {
  database.exec(`
    CREATE TRIGGER IF NOT EXISTS update_timestamp
    AFTER UPDATE ON user_location_preferences
    FOR EACH ROW
    BEGIN
      UPDATE user_location_preferences SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
    END;
  `);
}

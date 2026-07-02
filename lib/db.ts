import { DatabaseSync } from "node:sqlite";

const DB_PATH = Deno.env.get("DATABASE_PATH") ?? "data/open-scavenger.db";

let db: DatabaseSync | null = null;

export function getDb(): DatabaseSync {
  if (!db) {
    Deno.mkdirSync("data", { recursive: true });
    db = new DatabaseSync(DB_PATH);
    db.exec("PRAGMA journal_mode=WAL");
    db.exec("PRAGMA foreign_keys=ON");
    migrate(db);
  }
  return db;
}

function migrate(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS stations (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      lat REAL NOT NULL,
      lng REAL NOT NULL,
      image_url TEXT,
      audio_url TEXT,
      created_by TEXT NOT NULL DEFAULT 'anonymous',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS riddles (
      id TEXT PRIMARY KEY,
      station_id TEXT NOT NULL REFERENCES stations(id) ON DELETE CASCADE,
      type TEXT NOT NULL DEFAULT 'discovery' CHECK (type IN ('discovery', 'challenge')),
      question TEXT NOT NULL,
      answer_type TEXT NOT NULL CHECK (answer_type IN ('photo', 'video', 'voice', 'text')),
      verification_criteria TEXT NOT NULL,
      hint TEXT,
      difficulty TEXT NOT NULL DEFAULT 'medium' CHECK (difficulty IN ('easy', 'medium', 'hard'))
    );

    CREATE TABLE IF NOT EXISTS hunts (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      station_ids TEXT NOT NULL DEFAULT '[]',
      mode TEXT NOT NULL DEFAULT 'discovery' CHECK (mode IN ('discovery', 'challenge', 'full')),
      map_overlay TEXT,
      theme TEXT,
      estimated_duration INTEGER,
      age_range_min INTEGER,
      age_range_max INTEGER,
      created_by TEXT NOT NULL DEFAULT 'anonymous',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS play_sessions (
      id TEXT PRIMARY KEY,
      hunt_id TEXT NOT NULL REFERENCES hunts(id) ON DELETE CASCADE,
      player_id TEXT NOT NULL,
      completed_station_ids TEXT NOT NULL DEFAULT '[]',
      current_station_index INTEGER NOT NULL DEFAULT 0,
      started_at TEXT NOT NULL DEFAULT (datetime('now')),
      completed_at TEXT
    );

    CREATE INDEX IF NOT EXISTS idx_riddles_station ON riddles(station_id);
    CREATE INDEX IF NOT EXISTS idx_sessions_hunt ON play_sessions(hunt_id);
    CREATE INDEX IF NOT EXISTS idx_sessions_player ON play_sessions(player_id);
  `);

  // Migrate existing DBs
  try { db.exec(`ALTER TABLE riddles ADD COLUMN type TEXT NOT NULL DEFAULT 'discovery'`); } catch { /* already exists */ }
  try { db.exec(`ALTER TABLE hunts ADD COLUMN mode TEXT NOT NULL DEFAULT 'discovery'`); } catch { /* already exists */ }
}

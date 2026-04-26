import Database from 'better-sqlite3';
import { mkdirSync } from 'node:fs';
import { dbPath, inspirerHome } from '../paths.js';

let _db: Database.Database | null = null;

export function openDb(): Database.Database {
  if (_db) return _db;
  mkdirSync(inspirerHome(), { recursive: true });
  const db = new Database(dbPath());
  db.pragma('journal_mode = WAL');
  migrate(db);
  _db = db;
  return db;
}

export function closeDb(): void {
  if (_db) {
    _db.close();
    _db = null;
  }
}

function migrate(db: Database.Database): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS entries (
      id TEXT PRIMARY KEY,
      input TEXT NOT NULL,
      input_normalized TEXT NOT NULL,
      input_type TEXT NOT NULL,
      detected_language TEXT,
      forced_language TEXT,
      provider_id TEXT NOT NULL,
      model_id TEXT NOT NULL,
      fields_json TEXT NOT NULL,
      is_favorite INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_entries_recent ON entries(created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_entries_favorite ON entries(is_favorite, created_at DESC);
  `);

  const cols = db.prepare(`PRAGMA table_info(entries)`).all() as { name: string }[];
  if (!cols.some((c) => c.name === 'forced_language')) {
    db.exec(`ALTER TABLE entries ADD COLUMN forced_language TEXT`);
  }
  if (!cols.some((c) => c.name === 'source_kind')) {
    db.exec(`ALTER TABLE entries ADD COLUMN source_kind TEXT NOT NULL DEFAULT 'lookup'`);
  }
  if (!cols.some((c) => c.name === 'source_query')) {
    db.exec(`ALTER TABLE entries ADD COLUMN source_query TEXT`);
  }
  db.exec(`CREATE INDEX IF NOT EXISTS idx_entries_lookup_v2
      ON entries(input_normalized, provider_id, model_id, forced_language, created_at DESC)`);
  db.exec(`CREATE INDEX IF NOT EXISTS idx_entries_source
      ON entries(source_kind, source_query, created_at DESC)`);
}

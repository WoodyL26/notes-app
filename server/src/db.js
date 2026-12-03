import sqlite3 from 'sqlite3';
import { open } from 'sqlite';

const DB_PATH = process.env.DB_PATH || './notes.db';

// Current time as ISO 8601 UTC, e.g. 2026-12-04T01:59:00.123Z.
// The trailing "Z" tells the browser it's UTC, so it converts to local time correctly.
export const NOW_ISO = "strftime('%Y-%m-%dT%H:%M:%fZ', 'now')";

let db;

// Open the database once and create the table if it doesn't exist yet.
export async function initDb() {
  db = await open({ filename: DB_PATH, driver: sqlite3.Database });

  await db.exec(`
    CREATE TABLE IF NOT EXISTS notes (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      title      TEXT NOT NULL,
      content    TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (${NOW_ISO}),
      updated_at TEXT NOT NULL DEFAULT (${NOW_ISO})
    )
  `);

  return db;
}

export function getDb() {
  if (!db) throw new Error('Database not initialised. Call initDb() first.');
  return db;
}

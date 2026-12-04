import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import sqlite3 from 'sqlite3';
import { open } from 'sqlite';

// Where the database file lives:
// 1. DB_PATH if set explicitly.
// 2. On Railway, inside the attached volume (Railway sets RAILWAY_VOLUME_MOUNT_PATH),
//    because the normal container disk is wiped on every redeploy.
// 3. Otherwise ./notes.db for local development.
const DB_PATH =
  process.env.DB_PATH ||
  (process.env.RAILWAY_VOLUME_MOUNT_PATH
    ? join(process.env.RAILWAY_VOLUME_MOUNT_PATH, 'notes.db')
    : './notes.db');

// Current time as ISO 8601 UTC, e.g. 2026-12-04T01:59:00.123Z.
// The trailing "Z" tells the browser it's UTC, so it converts to local time correctly.
export const NOW_ISO = "strftime('%Y-%m-%dT%H:%M:%fZ', 'now')";

let db;

// Open the database once and create the table if it doesn't exist yet.
export async function initDb() {
  mkdirSync(dirname(DB_PATH), { recursive: true });
  console.log(`Using SQLite database at ${DB_PATH}`);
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

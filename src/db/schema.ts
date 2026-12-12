import type { SQLiteDatabase } from 'expo-sqlite';

import { runMigrations } from './migrate';

const migrations = [
  async (db: SQLiteDatabase) => {
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS habits (
        id TEXT PRIMARY KEY NOT NULL,
        title TEXT NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        icon TEXT NOT NULL,
        color TEXT NOT NULL,
        frequency TEXT NOT NULL,
        target_value INTEGER NOT NULL DEFAULT 1 CHECK (target_value >= 1),
        unit TEXT NOT NULL DEFAULT '',
        reminder_time TEXT,
        notification_ids TEXT NOT NULL DEFAULT '[]',
        start_date TEXT NOT NULL,
        created_at TEXT NOT NULL,
        is_active INTEGER NOT NULL DEFAULT 1,
        sort_order INTEGER NOT NULL DEFAULT 0
      );
      CREATE TABLE IF NOT EXISTS habit_completions (
        id TEXT PRIMARY KEY NOT NULL,
        habit_id TEXT NOT NULL REFERENCES habits(id) ON DELETE CASCADE,
        date TEXT NOT NULL,
        completed_value INTEGER NOT NULL CHECK (completed_value >= 0),
        is_completed INTEGER NOT NULL DEFAULT 0,
        UNIQUE (habit_id, date)
      );
      CREATE INDEX IF NOT EXISTS idx_hc_date ON habit_completions(date);
    `);
  },
];

export async function initDatabase(db: SQLiteDatabase): Promise<void> {
  await runMigrations(db, migrations);
}

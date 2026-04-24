import { app } from 'electron'
import Database from 'better-sqlite3'
import { join } from 'path'

let db: Database.Database | null = null

export function getDb(): Database.Database {
  if (!db) throw new Error('DB not initialized')
  return db
}

export function initDb(): void {
  if (db) return
  const file = join(app.getPath('userData'), 'wubi-notes.sqlite')
  db = new Database(file)
  db.pragma('journal_mode = WAL')
  db.pragma('foreign_keys = ON')
  migrate(db)
}

export function closeDb(): void {
  if (db) {
    db.close()
    db = null
  }
}

function migrate(d: Database.Database): void {
  d.exec(`
    CREATE TABLE IF NOT EXISTS meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS articles (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS user_codes (
      char TEXT PRIMARY KEY,
      code TEXT NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS progress (
      lesson_id TEXT PRIMARY KEY,
      status TEXT NOT NULL,
      best_accuracy REAL NOT NULL DEFAULT 0,
      best_speed REAL NOT NULL DEFAULT 0,
      attempts INTEGER NOT NULL DEFAULT 0,
      updated_at INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS errors (
      lesson_id TEXT NOT NULL,
      item_display TEXT NOT NULL,
      item_expected TEXT NOT NULL,
      mistakes INTEGER NOT NULL DEFAULT 0,
      last_seen_at INTEGER NOT NULL,
      PRIMARY KEY (lesson_id, item_display)
    );
  `)
}

/* ───────── articles ───────── */

export interface DbArticle {
  id: string
  title: string
  body: string
  createdAt: number
}

export function listArticles(): DbArticle[] {
  const rows = getDb()
    .prepare('SELECT id, title, body, created_at AS createdAt FROM articles ORDER BY created_at DESC')
    .all() as DbArticle[]
  return rows
}

export function addArticle(a: DbArticle): void {
  getDb()
    .prepare('INSERT OR REPLACE INTO articles (id, title, body, created_at) VALUES (?, ?, ?, ?)')
    .run(a.id, a.title, a.body, a.createdAt)
}

export function removeArticle(id: string): void {
  getDb().prepare('DELETE FROM articles WHERE id = ?').run(id)
}

/* ───────── meta (active article, misc singletons) ───────── */

export function getMeta(key: string): string | null {
  const row = getDb().prepare('SELECT value FROM meta WHERE key = ?').get(key) as
    | { value: string }
    | undefined
  return row?.value ?? null
}

export function setMeta(key: string, value: string | null): void {
  if (value === null) {
    getDb().prepare('DELETE FROM meta WHERE key = ?').run(key)
  } else {
    getDb().prepare('INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)').run(key, value)
  }
}

/* ───────── user codes ───────── */

export function listUserCodes(): Record<string, string> {
  const rows = getDb().prepare('SELECT char, code FROM user_codes').all() as Array<{
    char: string
    code: string
  }>
  const out: Record<string, string> = {}
  for (const r of rows) out[r.char] = r.code
  return out
}

export function setUserCode(ch: string, code: string): void {
  getDb()
    .prepare(
      'INSERT OR REPLACE INTO user_codes (char, code, updated_at) VALUES (?, ?, ?)'
    )
    .run(ch, code, Date.now())
}

export function removeUserCode(ch: string): void {
  getDb().prepare('DELETE FROM user_codes WHERE char = ?').run(ch)
}

/* ───────── progress ───────── */

export interface DbLessonProgress {
  lessonId: string
  status: string
  bestAccuracy: number
  bestSpeed: number
  attempts: number
  updatedAt: number
}

export function listProgress(): DbLessonProgress[] {
  return getDb()
    .prepare(
      'SELECT lesson_id AS lessonId, status, best_accuracy AS bestAccuracy, best_speed AS bestSpeed, attempts, updated_at AS updatedAt FROM progress'
    )
    .all() as DbLessonProgress[]
}

export function upsertProgress(p: DbLessonProgress): void {
  getDb()
    .prepare(
      `INSERT INTO progress (lesson_id, status, best_accuracy, best_speed, attempts, updated_at)
       VALUES (@lessonId, @status, @bestAccuracy, @bestSpeed, @attempts, @updatedAt)
       ON CONFLICT(lesson_id) DO UPDATE SET
         status=excluded.status,
         best_accuracy=excluded.best_accuracy,
         best_speed=excluded.best_speed,
         attempts=excluded.attempts,
         updated_at=excluded.updated_at`
    )
    .run(p)
}

/* ───────── errors (错题本) ───────── */

export interface DbErrorRow {
  lessonId: string
  itemDisplay: string
  itemExpected: string
  mistakes: number
  lastSeenAt: number
}

export function recordError(
  lessonId: string,
  itemDisplay: string,
  itemExpected: string
): void {
  getDb()
    .prepare(
      `INSERT INTO errors (lesson_id, item_display, item_expected, mistakes, last_seen_at)
       VALUES (?, ?, ?, 1, ?)
       ON CONFLICT(lesson_id, item_display) DO UPDATE SET
         mistakes = mistakes + 1,
         last_seen_at = excluded.last_seen_at,
         item_expected = excluded.item_expected`
    )
    .run(lessonId, itemDisplay, itemExpected, Date.now())
}

export function listErrors(limit = 100): DbErrorRow[] {
  return getDb()
    .prepare(
      `SELECT lesson_id AS lessonId, item_display AS itemDisplay,
              item_expected AS itemExpected, mistakes, last_seen_at AS lastSeenAt
       FROM errors ORDER BY mistakes DESC, last_seen_at DESC LIMIT ?`
    )
    .all(limit) as DbErrorRow[]
}

export function clearErrors(): void {
  getDb().prepare('DELETE FROM errors').run()
}

export function removeError(lessonId: string, itemDisplay: string): void {
  getDb()
    .prepare('DELETE FROM errors WHERE lesson_id = ? AND item_display = ?')
    .run(lessonId, itemDisplay)
}

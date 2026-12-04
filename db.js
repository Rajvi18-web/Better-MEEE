// DATABASE: everything is saved in one file using SQLite (built into Node.js).
const { DatabaseSync } = require('node:sqlite');

function openDatabase(file) {
  const db = new DatabaseSync(file);
  db.exec(`
    PRAGMA foreign_keys = ON;

    -- Habits repeat every day
    CREATE TABLE IF NOT EXISTS habits (
      id    INTEGER PRIMARY KEY AUTOINCREMENT,
      name  TEXT NOT NULL
    );

    -- One row for each day a habit was done
    CREATE TABLE IF NOT EXISTS habit_logs (
      habit_id INTEGER NOT NULL REFERENCES habits(id) ON DELETE CASCADE,
      date     TEXT NOT NULL,
      PRIMARY KEY (habit_id, date)
    );

    -- Goals belong to a single day
    CREATE TABLE IF NOT EXISTS goals (
      id    INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      date  TEXT NOT NULL,
      done  INTEGER NOT NULL DEFAULT 0
    );
  `);
  return db;
}

module.exports = { openDatabase };

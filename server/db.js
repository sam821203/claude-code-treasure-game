const path = require('path');
const fs = require('fs');
const Database = require('better-sqlite3');

const dataDir = path.join(__dirname, 'data');
fs.mkdirSync(dataDir, { recursive: true });

const db = new Database(path.join(dataDir, 'game.db'));
db.pragma('journal_mode = WAL');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    high_score INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
`);

const statements = {
  getUserByUsername: db.prepare('SELECT * FROM users WHERE username = ?'),
  getUserById: db.prepare('SELECT * FROM users WHERE id = ?'),
  createUser: db.prepare(
    'INSERT INTO users (username, password_hash) VALUES (?, ?)'
  ),
  updateHighScoreIfHigher: db.prepare(
    'UPDATE users SET high_score = ? WHERE id = ? AND ? > high_score'
  ),
};

function getUserByUsername(username) {
  return statements.getUserByUsername.get(username);
}

function getUserById(id) {
  return statements.getUserById.get(id);
}

function createUser(username, passwordHash) {
  const info = statements.createUser.run(username, passwordHash);
  return getUserById(info.lastInsertRowid);
}

function updateHighScoreIfHigher(id, score) {
  statements.updateHighScoreIfHigher.run(score, id, score);
  return getUserById(id);
}

module.exports = {
  db,
  getUserByUsername,
  getUserById,
  createUser,
  updateHighScoreIfHigher,
};

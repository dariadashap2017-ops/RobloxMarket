import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

const dbPath = path.join(process.cwd(), 'database.sqlite');
const db = new Database(dbPath);

// Initialize Database
export function initDb() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      nickname TEXT UNIQUE,
      password TEXT, -- Only for admin
      is_admin INTEGER DEFAULT 0,
      is_banned INTEGER DEFAULT 0,
      balance REAL DEFAULT 0,
      created_at INTEGER
    );

    CREATE TABLE IF NOT EXISTS items (
      id TEXT PRIMARY KEY,
      seller_id TEXT,
      title TEXT,
      description TEXT,
      price REAL,
      image_url TEXT,
      category TEXT,
      game TEXT,
      status TEXT DEFAULT 'pending', -- pending, approved, rejected, sold
      rejection_reason TEXT,
      created_at INTEGER,
      FOREIGN KEY(seller_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS chats (
      id TEXT PRIMARY KEY,
      item_id TEXT,
      buyer_id TEXT,
      seller_id TEXT,
      status TEXT DEFAULT 'open', -- open, completed_by_seller, completed_by_buyer
      created_at INTEGER,
      FOREIGN KEY(item_id) REFERENCES items(id),
      FOREIGN KEY(buyer_id) REFERENCES users(id),
      FOREIGN KEY(seller_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY,
      chat_id TEXT,
      sender_id TEXT,
      content TEXT,
      created_at INTEGER,
      FOREIGN KEY(chat_id) REFERENCES chats(id),
      FOREIGN KEY(sender_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS reviews (
      id TEXT PRIMARY KEY,
      item_id TEXT,
      reviewer_id TEXT,
      target_user_id TEXT, -- Seller
      rating INTEGER,
      comment TEXT,
      created_at INTEGER,
      FOREIGN KEY(item_id) REFERENCES items(id),
      FOREIGN KEY(reviewer_id) REFERENCES users(id),
      FOREIGN KEY(target_user_id) REFERENCES users(id)
    );
  `);

  // Create Admin if not exists or update password
  const admin = db.prepare('SELECT * FROM users WHERE nickname = ?').get('admin');
  if (!admin) {
    const adminId = 'admin-static-id';
    db.prepare('INSERT INTO users (id, nickname, password, is_admin, created_at) VALUES (?, ?, ?, ?, ?)').run(
      adminId,
      'admin',
      '(EYWH:\\al?d.5m1',
      1,
      Date.now()
    );
    console.log('Admin account created with static ID.');
  } else {
    // Update admin password to the new one
    db.prepare('UPDATE users SET password = ? WHERE nickname = ?').run('(EYWH:\\al?d.5m1', 'admin');
  }

  // Add soft delete columns if they don't exist
  try {
    db.prepare('ALTER TABLE items ADD COLUMN is_deleted INTEGER DEFAULT 0').run();
    db.prepare('ALTER TABLE items ADD COLUMN deletion_reason TEXT').run();
  } catch (e) {
    // Columns likely exist
  }

  // Add balance column if it doesn't exist
  try {
    db.prepare('ALTER TABLE users ADD COLUMN balance REAL DEFAULT 0').run();
  } catch (e) {
    // Column likely exists
  }

  // Add secret_code to items
  try {
    db.prepare('ALTER TABLE items ADD COLUMN secret_code TEXT').run();
  } catch (e) {
    // Column likely exists
  }

  // Add type to chats
  try {
    db.prepare("ALTER TABLE chats ADD COLUMN type TEXT DEFAULT 'item'").run();
  } catch (e) {
    // Column likely exists
  }
}

export default db;

const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const bcrypt = require('bcryptjs');

const dbPath = process.env.DATABASE_PATH || path.join(__dirname, 'hr_system.db');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Database connection failed:', err);
  } else {
    console.log('Connected to the SQLite database.');
  }
});

// Helper function to run query wrapped in a promise
const run = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) reject(err);
      else resolve(this);
    });
  });
};

// Helper function to get single row
const get = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
};

// Helper function to get multiple rows
const all = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
};

// Initialize schema and seed data
const initDb = async () => {
  // Enable foreign keys
  await run('PRAGMA foreign_keys = ON');

  // Create Users table
  await run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      name TEXT NOT NULL,
      role TEXT CHECK(role IN ('Admin', 'Management', 'Staff', 'HR')) NOT NULL,
      annual_leave_balance INTEGER DEFAULT 14,
      sick_leave_balance INTEGER DEFAULT 14,
      sick_claim_balance REAL DEFAULT 1000.0,
      date_start_of_work TEXT DEFAULT '2026-01-01',
      needs_password_change INTEGER DEFAULT 0,
      email TEXT DEFAULT '',
      mobile TEXT DEFAULT '',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Create Attendance table
  await run(`
    CREATE TABLE IF NOT EXISTS attendance (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      date TEXT NOT NULL, -- YYYY-MM-DD
      clock_in TEXT,      -- HH:MM:SS or ISO string
      clock_out TEXT,     -- HH:MM:SS or ISO string
      clock_in_selfie TEXT,
      clock_out_selfie TEXT,
      clock_in_location TEXT,
      clock_out_location TEXT,
      hours_worked REAL DEFAULT 0,
      overtime_hours REAL DEFAULT 0,
      FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
    )
  `);

  // Create Leave Applications table
  await run(`
    CREATE TABLE IF NOT EXISTS leave_applications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      leave_type TEXT CHECK(leave_type IN ('Annual Leave', 'Sick Leave', 'Emergency Leave', 'Unpaid Leave')) NOT NULL,
      start_date TEXT NOT NULL, -- YYYY-MM-DD
      end_date TEXT NOT NULL,   -- YYYY-MM-DD
      reason TEXT,
      status TEXT CHECK(status IN ('Pending', 'Approved', 'Rejected')) DEFAULT 'Pending',
      attachment_path TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
    )
  `);

  // Create Overtime Logs table
  await run(`
    CREATE TABLE IF NOT EXISTS overtime_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      date TEXT NOT NULL, -- YYYY-MM-DD
      hours REAL NOT NULL,
      notes TEXT,
      status TEXT CHECK(status IN ('Pending', 'Approved', 'Rejected')) DEFAULT 'Pending',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
    )
  `);

  // Create Notifications table
  await run(`
    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      type TEXT CHECK(type IN ('WhatsApp', 'Email')) NOT NULL,
      recipient_name TEXT NOT NULL,
      destination TEXT NOT NULL,
      message TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Seed default users if users table is empty
  const userCount = await get('SELECT COUNT(*) as count FROM users');
  if (userCount.count === 0) {
    console.log('Seeding default users...');

    const adminHash = await bcrypt.hash('admin123', 10);
    const managerHash = await bcrypt.hash('manager123', 10);
    const hrHash = await bcrypt.hash('hr123', 10);
    const staffHash = await bcrypt.hash('staff123', 10);

    await run('INSERT INTO users (username, password_hash, name, role, sick_claim_balance, date_start_of_work, email, mobile, needs_password_change) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', [
      'admin', adminHash, 'System Admin', 'Admin', 1000.0, '2026-01-01', 'admin@jpsb.com.my', '+6012-3456789', 0
    ]);
    await run('INSERT INTO users (username, password_hash, name, role, sick_claim_balance, date_start_of_work, email, mobile, needs_password_change) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', [
      'manager', managerHash, 'John Manager', 'Management', 1000.0, '2026-01-01', 'manager@jpsb.com.my', '+6012-9876543', 0
    ]);
    await run('INSERT INTO users (username, password_hash, name, role, sick_claim_balance, date_start_of_work, email, mobile, needs_password_change) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', [
      'hr', hrHash, 'Sarah HR', 'HR', 1000.0, '2026-01-01', 'hr@jpsb.com.my', '+6012-5551234', 0
    ]);
    await run('INSERT INTO users (username, password_hash, name, role, sick_claim_balance, date_start_of_work, email, mobile, needs_password_change) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', [
      'staff', staffHash, 'Alex Staff', 'Staff', 1000.0, '2026-01-01', 'staff@jpsb.com.my', '+6012-7778899', 0
    ]);

    console.log('Default users seeded successfully!');
  }
};

module.exports = {
  db,
  run,
  get,
  all,
  initDb
};

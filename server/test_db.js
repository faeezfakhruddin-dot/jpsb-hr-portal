const { initDb, get, all } = require('./database');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('./middleware/auth');

async function runTests() {
  console.log('🧪 Starting HR Management System Backend Verification Test...\n');

  try {
    // 1. Initialize Database
    console.log('⏳ Step 1: Initializing database...');
    await initDb();
    console.log('✅ Database initialized successfully.\n');

    // 2. Verify Database Tables
    console.log('⏳ Step 2: Verifying table schemas...');
    const tables = ['users', 'attendance', 'leave_applications', 'overtime_logs', 'notifications'];
    for (const table of tables) {
      const result = await get(`SELECT name FROM sqlite_master WHERE type='table' AND name=?`, [table]);
      if (result) {
        console.log(`✅ Table '${table}' exists.`);
      } else {
        throw new Error(`Table '${table}' is missing!`);
      }
    }
    console.log('');

    // 3. Verify Seeded Users
    console.log('⏳ Step 3: Verifying seeded accounts...');
    const users = await all('SELECT id, username, name, role, email FROM users');
    console.log(`✅ Found ${users.length} seeded users in database:`);
    users.forEach(u => {
      console.log(`   - ID: ${u.id} | Username: ${u.username} | Name: ${u.name} | Role: ${u.role}`);
    });
    console.log('');

    // 4. Test Password Verification
    console.log('⏳ Step 4: Testing credentials hashing (bcrypt)...');
    const testCases = [
      { username: 'admin', password: 'admin123' },
      { username: 'manager', password: 'manager123' },
      { username: 'hr', password: 'hr123' },
      { username: 'staff', password: 'staff123' }
    ];

    for (const test of testCases) {
      const user = await get('SELECT password_hash FROM users WHERE username = ?', [test.username]);
      if (!user) {
        throw new Error(`User ${test.username} not found in database!`);
      }
      const isMatch = await bcrypt.compare(test.password, user.password_hash);
      if (isMatch) {
        console.log(`✅ Credentials for '${test.username}' are valid.`);
      } else {
        throw new Error(`Password verification failed for user '${test.username}'!`);
      }
    }
    console.log('');

    // 5. Test JWT Signing and Verification
    console.log('⏳ Step 5: Testing JWT authorization tokens...');
    const testPayload = { id: 1, username: 'admin', role: 'Admin' };
    const token = jwt.sign(testPayload, JWT_SECRET, { expiresIn: '1h' });
    const decoded = jwt.verify(token, JWT_SECRET);
    if (decoded && decoded.username === 'admin') {
      console.log('✅ JWT sign/verify loop succeeded.');
    } else {
      throw new Error('JWT verification failed!');
    }
    console.log('');

    console.log('🎉 All backend and database integration tests PASSED successfully!');
    process.exit(0);

  } catch (err) {
    console.error('❌ Test failed with error:', err.message);
    process.exit(1);
  }
}

runTests();

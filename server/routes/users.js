const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const db = require('../database');
const { authenticateToken, roleGuard } = require('../middleware/auth');

// Apply token authentication to all routes in this file
router.use(authenticateToken);

// GET /api/users - Get all users (Admin, Management, and HR need access for employee selections)
router.get('/', roleGuard(['Admin', 'Management', 'HR']), async (req, res) => {
  try {
    const users = await db.all('SELECT id, username, name, role, annual_leave_balance, sick_leave_balance, sick_claim_balance, date_start_of_work, needs_password_change, email, mobile, created_at FROM users');
    res.json({ users });
  } catch (err) {
    console.error('Error listing users:', err);
    res.status(500).json({ error: 'Failed to retrieve users' });
  }
});

// POST /api/users - Create a new user
router.post('/', roleGuard(['Admin']), async (req, res) => {
  const { username, password, name, role, annual_leave_balance, sick_leave_balance, sick_claim_balance, date_start_of_work, email, mobile } = req.body;

  if (!username || !password || !name || !role) {
    return res.status(400).json({ error: 'Username, password, name, and role are required' });
  }

  const normalizedUsername = username.toLowerCase().trim();

  try {
    const existingUser = await db.get('SELECT id FROM users WHERE username = ?', [normalizedUsername]);
    if (existingUser) {
      return res.status(400).json({ error: 'Username already exists' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const annualBalance = annual_leave_balance !== undefined ? parseInt(annual_leave_balance) : 14;
    const sickBalance = sick_leave_balance !== undefined ? parseInt(sick_leave_balance) : 14;
    const sickClaim = sick_claim_balance !== undefined ? parseFloat(sick_claim_balance) : 1000.0;
    const startWorkDate = date_start_of_work || '2026-01-01';
    const emailVal = email || `${normalizedUsername}@jpsb.com.my`;
    const mobileVal = mobile || '+6012-0000000';
    const needsChange = 1; // Newly registered users must change password on first login!

    const result = await db.run(
      `INSERT INTO users (username, password_hash, name, role, annual_leave_balance, sick_leave_balance, sick_claim_balance, date_start_of_work, email, mobile, needs_password_change) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [normalizedUsername, passwordHash, name, role, annualBalance, sickBalance, sickClaim, startWorkDate, emailVal, mobileVal, needsChange]
    );

    res.status(201).json({
      message: 'User created successfully',
      user: {
        id: result.lastID,
        username: normalizedUsername,
        name,
        role,
        annual_leave_balance: annualBalance,
        sick_leave_balance: sickBalance,
        sick_claim_balance: sickClaim,
        date_start_of_work: startWorkDate,
        email: emailVal,
        mobile: mobileVal,
        needs_password_change: needsChange
      }
    });
  } catch (err) {
    console.error('Error creating user:', err);
    res.status(500).json({ error: 'Failed to create user' });
  }
});

// PUT /api/users/:id - Update user details
router.put('/:id', roleGuard(['Admin']), async (req, res) => {
  const { id } = req.params;
  const { username, password, name, role, annual_leave_balance, sick_leave_balance, sick_claim_balance, date_start_of_work, email, mobile } = req.body;

  if (!username || !name || !role) {
    return res.status(400).json({ error: 'Username, name, and role are required' });
  }

  const normalizedUsername = username.toLowerCase().trim();

  try {
    const user = await db.get('SELECT * FROM users WHERE id = ?', [id]);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Check if new username is already taken by another user
    const dupeUser = await db.get('SELECT id FROM users WHERE username = ? AND id != ?', [normalizedUsername, id]);
    if (dupeUser) {
      return res.status(400).json({ error: 'Username already exists' });
    }

    let passwordHash = user.password_hash;
    if (password && password.trim() !== '') {
      passwordHash = await bcrypt.hash(password, 10);
    }

    const annualBalance = annual_leave_balance !== undefined ? parseInt(annual_leave_balance) : user.annual_leave_balance;
    const sickBalance = sick_leave_balance !== undefined ? parseInt(sick_leave_balance) : user.sick_leave_balance;
    const sickClaim = sick_claim_balance !== undefined ? parseFloat(sick_claim_balance) : user.sick_claim_balance;
    const startWorkDate = date_start_of_work || user.date_start_of_work;
    const emailVal = email || user.email;
    const mobileVal = mobile || user.mobile;

    await db.run(
      `UPDATE users 
       SET username = ?, password_hash = ?, name = ?, role = ?, annual_leave_balance = ?, sick_leave_balance = ?, sick_claim_balance = ?, date_start_of_work = ?, email = ?, mobile = ? 
       WHERE id = ?`,
      [normalizedUsername, passwordHash, name, role, annualBalance, sickBalance, sickClaim, startWorkDate, emailVal, mobileVal, id]
    );

    res.json({
      message: 'User updated successfully',
      user: {
        id: parseInt(id),
        username: normalizedUsername,
        name,
        role,
        annual_leave_balance: annualBalance,
        sick_leave_balance: sickBalance,
        sick_claim_balance: sickClaim,
        date_start_of_work: startWorkDate,
        email: emailVal,
        mobile: mobileVal
      }
    });
  } catch (err) {
    console.error('Error updating user:', err);
    res.status(500).json({ error: 'Failed to update user' });
  }
});

// DELETE /api/users/:id - Delete a user
router.delete('/:id', roleGuard(['Admin']), async (req, res) => {
  const { id } = req.params;

  if (parseInt(id) === req.user.id) {
    return res.status(400).json({ error: 'You cannot delete your own admin account' });
  }

  try {
    const user = await db.get('SELECT id FROM users WHERE id = ?', [id]);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    await db.run('DELETE FROM users WHERE id = ?', [id]);
    res.json({ message: 'User deleted successfully' });
  } catch (err) {
    console.error('Error deleting user:', err);
    res.status(500).json({ error: 'Failed to delete user' });
  }
});

module.exports = router;

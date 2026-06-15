const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../database');
const { JWT_SECRET, authenticateToken } = require('../middleware/auth');

// POST /api/auth/login
router.post('/login', async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required' });
  }

  try {
    const user = await db.get('SELECT * FROM users WHERE username = ?', [username.toLowerCase().trim()]);
    if (!user) {
      return res.status(401).json({ error: 'Invalid username or password' });
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid username or password' });
    }

    const token = jwt.sign(
      { id: user.id, username: user.username, role: user.role, name: user.name },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        username: user.username,
        name: user.name,
        role: user.role,
        annual_leave_balance: user.annual_leave_balance,
        sick_leave_balance: user.sick_leave_balance,
        sick_claim_balance: user.sick_claim_balance,
        date_start_of_work: user.date_start_of_work,
        needs_password_change: user.needs_password_change,
        email: user.email,
        mobile: user.mobile
      }
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'An error occurred during login' });
  }
});

// POST /api/auth/forgot-password
router.post('/forgot-password', async (req, res) => {
  const { usernameOrEmail } = req.body;

  if (!usernameOrEmail) {
    return res.status(400).json({ error: 'Username or Email is required' });
  }

  const queryVal = usernameOrEmail.toLowerCase().trim();

  try {
    const user = await db.get(
      'SELECT * FROM users WHERE username = ? OR email = ?',
      [queryVal, queryVal]
    );

    if (!user) {
      return res.status(404).json({ error: 'No user account found with that username or email address' });
    }

    // Generate a secure temporary password
    const randomCode = Math.floor(100000 + Math.random() * 900000);
    const tempPassword = `RESET-${randomCode}`;
    const passwordHash = await bcrypt.hash(tempPassword, 10);

    // Update user password and force change on next login
    await db.run(
      'UPDATE users SET password_hash = ?, needs_password_change = 1 WHERE id = ?',
      [passwordHash, user.id]
    );

    // Create a simulated email notification
    const emailMessage = `[EMAIL SIMULATION] Hello ${user.name},\n\nWe received a request to reset your password for the JPSB HR Portal.\n\nYour temporary password is: ${tempPassword}\n\nPlease use this temporary password to log in. You will be prompted to set a new secure password immediately.\n\nBest regards,\nJPSB HR Security Gateway`;

    await db.run(
      'INSERT INTO notifications (user_id, type, recipient_name, destination, message) VALUES (?, ?, ?, ?, ?)',
      [user.id, 'Email', user.name, user.email || 'unknown@jpsb.com.my', emailMessage]
    );

    res.json({
      message: 'Password reset successful',
      email: user.email,
      tempPassword,
      previewMessage: emailMessage
    });
  } catch (err) {
    console.error('Forgot password error:', err);
    res.status(500).json({ error: 'An error occurred during password reset process' });
  }
});

// GET /api/auth/me
router.get('/me', authenticateToken, async (req, res) => {
  try {
    const user = await db.get('SELECT id, username, name, role, annual_leave_balance, sick_leave_balance, sick_claim_balance, date_start_of_work, needs_password_change, email, mobile FROM users WHERE id = ?', [req.user.id]);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.json({ user });
  } catch (err) {
    console.error('Error fetching profile:', err);
    res.status(500).json({ error: 'An error occurred fetching profile' });
  }
});

// POST /api/auth/change-password
router.post('/change-password', authenticateToken, async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const userId = req.user.id;

  if (!currentPassword || !newPassword) {
    return res.status(400).json({ error: 'Current password and new password are required' });
  }

  try {
    const user = await db.get('SELECT * FROM users WHERE id = ?', [userId]);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const isMatch = await bcrypt.compare(currentPassword, user.password_hash);
    if (!isMatch) {
      return res.status(400).json({ error: 'Current password is incorrect' });
    }

    const newHash = await bcrypt.hash(newPassword, 10);
    await db.run(
      'UPDATE users SET password_hash = ?, needs_password_change = 0 WHERE id = ?',
      [newHash, userId]
    );

    res.json({ message: 'Password changed successfully' });
  } catch (err) {
    console.error('Error changing password:', err);
    res.status(500).json({ error: 'Failed to change password' });
  }
});

// GET /api/auth/notifications - Retrieve user simulated notification logs
router.get('/notifications', authenticateToken, async (req, res) => {
  try {
    const list = await db.all('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 30', [req.user.id]);
    res.json({ notifications: list });
  } catch (err) {
    console.error('Error fetching notifications:', err);
    res.status(500).json({ error: 'Failed to retrieve notifications' });
  }
});

module.exports = router;

const express = require('express');
const router = express.Router();
const db = require('../database');
const { authenticateToken, roleGuard } = require('../middleware/auth');

// POST /api/overtime/log - Log overtime (Staff, HR, Management, Admin)
router.post('/log', authenticateToken, async (req, res) => {
  const { date, hours, notes } = req.body;
  const userId = req.user.id;

  if (!date || !hours) {
    return res.status(400).json({ error: 'Date and hours are required' });
  }

  const parsedHours = parseFloat(hours);
  if (isNaN(parsedHours) || parsedHours <= 0) {
    return res.status(400).json({ error: 'Hours must be a positive number' });
  }

  try {
    // Check if user already logged overtime for this date
    const existing = await db.get(
      'SELECT id FROM overtime_logs WHERE user_id = ? AND date = ?',
      [userId, date]
    );

    if (existing) {
      return res.status(400).json({ error: 'You have already logged overtime for this date' });
    }

    let status = 'Pending';
    // Admin overtime is auto-approved
    if (req.user.role === 'Admin') {
      status = 'Approved';
    }

    const result = await db.run(
      `INSERT INTO overtime_logs (user_id, date, hours, notes, status) 
       VALUES (?, ?, ?, ?, ?)`,
      [userId, date, parsedHours, notes || '', status]
    );

    // If auto-approved, sync with attendance log if it exists
    if (status === 'Approved') {
      await db.run(
        `UPDATE attendance 
         SET overtime_hours = ? 
         WHERE user_id = ? AND date = ?`,
        [parsedHours, userId, date]
      );
    }

    // Trigger Notification Simulation to Management and HR (including WhatsApp & Email)
    const user = await db.get('SELECT * FROM users WHERE id = ?', [userId]);
    const reviewers = await db.all("SELECT id, name, email, mobile, role FROM users WHERE role IN ('HR', 'Management', 'Admin')");
    const simulatedNotifications = [];
    
    for (const rev of reviewers) {
      const whatsAppMsg = `[WHATSAPP SIMULATION] Sent to ${rev.role} (${rev.name} - ${rev.mobile || '+6012-0000000'}): "New Overtime log submitted by ${user.name} for ${date} (${parsedHours} hrs). Status: Pending Approval."`;
      const emailMsg = `[EMAIL SIMULATION] Sent to ${rev.role} (${rev.name} - ${rev.email || 'hr@jpsb.com.my'}): "Subject: New Overtime Log Pending - ${user.name}. Details: ${notes || 'No notes provided'}."`;
      console.log(whatsAppMsg);
      console.log(emailMsg);
      
      // Save simulated records in database so recipient can see them in real-time in their visual inbox!
      await db.run('INSERT INTO notifications (user_id, type, recipient_name, destination, message) VALUES (?, ?, ?, ?, ?)', [
        rev.id, 'WhatsApp', rev.name, rev.mobile || '+6012-0000000', whatsAppMsg
      ]);
      await db.run('INSERT INTO notifications (user_id, type, recipient_name, destination, message) VALUES (?, ?, ?, ?, ?)', [
        rev.id, 'Email', rev.name, rev.email || 'hr@jpsb.com.my', emailMsg
      ]);

      simulatedNotifications.push({
        recipient: rev.name,
        role: rev.role,
        mobile: rev.mobile,
        email: rev.email,
        sms: whatsAppMsg,
        emailBody: emailMsg
      });
    }

    res.status(201).json({
      message: status === 'Approved' ? 'Overtime logged and approved' : 'Overtime logged successfully (Pending approval)',
      overtime: {
        id: result.lastID,
        date,
        hours: parsedHours,
        notes,
        status
      },
      simulatedNotifications
    });
  } catch (err) {
    console.error('Error logging overtime:', err);
    res.status(500).json({ error: 'Failed to log overtime' });
  }
});

// GET /api/overtime/my-logs - View personal overtime logs
router.get('/my-logs', authenticateToken, async (req, res) => {
  try {
    const logs = await db.all(
      'SELECT * FROM overtime_logs WHERE user_id = ? ORDER BY date DESC',
      [req.user.id]
    );
    res.json({ logs });
  } catch (err) {
    console.error('Error fetching personal overtime logs:', err);
    res.status(500).json({ error: 'Failed to retrieve overtime logs' });
  }
});

// GET /api/overtime/logs - View all logs (Management, HR, Admin only)
router.get('/logs', authenticateToken, roleGuard(['Management', 'HR', 'Admin']), async (req, res) => {
  const { name, status } = req.query;

  let query = `
    SELECT o.*, u.name as employee_name, u.role as employee_role
    FROM overtime_logs o
    JOIN users u ON o.user_id = u.id
    WHERE 1=1
  `;
  const params = [];

  if (name) {
    query += ` AND u.name LIKE ?`;
    params.push(`%${name}%`);
  }
  if (status) {
    query += ` AND o.status = ?`;
    params.push(status);
  }

  query += ` ORDER BY o.date DESC, o.created_at DESC`;

  try {
    const logs = await db.all(query, params);
    res.json({ logs });
  } catch (err) {
    console.error('Error fetching overtime logs queue:', err);
    res.status(500).json({ error: 'Failed to retrieve overtime logs queue' });
  }
});

// POST /api/overtime/:id/status - Approve or reject overtime
router.post('/:id/status', authenticateToken, roleGuard(['Management', 'Admin']), async (req, res) => {
  const { id } = req.params;
  const { status } = req.body; // 'Approved' or 'Rejected'

  if (!['Approved', 'Rejected'].includes(status)) {
    return res.status(400).json({ error: 'Invalid status. Must be Approved or Rejected' });
  }

  try {
    const otLog = await db.get('SELECT * FROM overtime_logs WHERE id = ?', [id]);
    if (!otLog) {
      return res.status(404).json({ error: 'Overtime log not found' });
    }

    if (otLog.status !== 'Pending') {
      return res.status(400).json({ error: `This overtime log is already ${otLog.status.toLowerCase()}` });
    }

    // Update status
    await db.run('UPDATE overtime_logs SET status = ? WHERE id = ?', [status, id]);

    // If approved, update matching attendance record if it exists
    if (status === 'Approved') {
      await db.run(
        `UPDATE attendance 
         SET overtime_hours = ? 
         WHERE user_id = ? AND date = ?`,
        [otLog.hours, otLog.user_id, otLog.date]
      );
    } else {
      await db.run(
        `UPDATE attendance 
         SET overtime_hours = 0 
         WHERE user_id = ? AND date = ?`,
        [otLog.user_id, otLog.date]
      );
    }

    // Trigger Notification Simulation to Applicant Staff (including WhatsApp & Email)
    const applicant = await db.get('SELECT * FROM users WHERE id = ?', [otLog.user_id]);
    const whatsAppMsg = `[WHATSAPP SIMULATION] Sent to Staff (${applicant.name} - ${applicant.mobile || '+6012-0000000'}): "Your Overtime log for ${otLog.date} has been ${status} by ${req.user.name}."`;
    const emailMsg = `[EMAIL SIMULATION] Sent to Staff (${applicant.name} - ${applicant.email || 'staff@jpsb.com.my'}): "Subject: Overtime Log ${status} - JPSB HR Portal."`;
    console.log(whatsAppMsg);
    console.log(emailMsg);
    
    // Save simulated records in database so recipient can see them in real-time in their visual inbox!
    await db.run('INSERT INTO notifications (user_id, type, recipient_name, destination, message) VALUES (?, ?, ?, ?, ?)', [
      applicant.id, 'WhatsApp', applicant.name, applicant.mobile || '+6012-0000000', whatsAppMsg
    ]);
    await db.run('INSERT INTO notifications (user_id, type, recipient_name, destination, message) VALUES (?, ?, ?, ?, ?)', [
      applicant.id, 'Email', applicant.name, applicant.email || 'staff@jpsb.com.my', emailMsg
    ]);

    const simulatedNotifications = [{
      recipient: applicant.name,
      role: applicant.role,
      mobile: applicant.mobile,
      email: applicant.email,
      sms: whatsAppMsg,
      emailBody: emailMsg
    }];

    res.json({ 
      message: `Overtime log successfully ${status.toLowerCase()}`,
      overtime_id: id,
      status: status,
      simulatedNotifications
    });
  } catch (err) {
    console.error('Error updating overtime log status:', err);
    res.status(500).json({ error: 'Failed to update overtime status' });
  }
});

module.exports = router;

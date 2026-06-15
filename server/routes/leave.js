const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const db = require('../database');
const { authenticateToken, roleGuard } = require('../middleware/auth');

// Ensure upload directory exists
const attachmentDir = path.join(__dirname, '..', 'uploads', 'attachments');
if (!fs.existsSync(attachmentDir)) {
  fs.mkdirSync(attachmentDir, { recursive: true });
}

// Multer storage configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, attachmentDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, `attachment-${req.user.id}-${uniqueSuffix}${path.extname(file.originalname) || '.pdf'}`);
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit
});

// Helper: Calculate days between start and end dates inclusive
const getDurationInDays = (startDateStr, endDateStr) => {
  const start = new Date(startDateStr);
  const end = new Date(endDateStr);
  // Clear time components
  start.setHours(0, 0, 0, 0);
  end.setHours(0, 0, 0, 0);
  
  const diffTime = end.getTime() - start.getTime();
  if (diffTime < 0) return 0;
  
  const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24)) + 1;
  return diffDays;
};

// GET /api/leave/balances - View own balances
router.get('/balances', authenticateToken, async (req, res) => {
  try {
    const balances = await db.get(
      'SELECT annual_leave_balance, sick_leave_balance FROM users WHERE id = ?',
      [req.user.id]
    );
    res.json(balances);
  } catch (err) {
    console.error('Error fetching balances:', err);
    res.status(500).json({ error: 'Failed to retrieve leave balances' });
  }
});

// GET /api/leave/my-applications - View own applications
router.get('/my-applications', authenticateToken, async (req, res) => {
  try {
    const applications = await db.all(
      'SELECT * FROM leave_applications WHERE user_id = ? ORDER BY start_date DESC',
      [req.user.id]
    );
    res.json({ applications });
  } catch (err) {
    console.error('Error fetching personal applications:', err);
    res.status(500).json({ error: 'Failed to retrieve leave history' });
  }
});

// POST /api/leave/apply - Submit a leave application
router.post('/apply', authenticateToken, upload.single('attachment'), async (req, res) => {
  const { leave_type, start_date, end_date, reason } = req.body;
  const userId = req.user.id;
  const attachmentPath = req.file ? `/uploads/attachments/${req.file.filename}` : null;

  if (!leave_type || !start_date || !end_date) {
    return res.status(400).json({ error: 'Leave type, start date, and end date are required' });
  }

  const duration = getDurationInDays(start_date, end_date);
  if (duration <= 0) {
    return res.status(400).json({ error: 'End date must be on or after start date' });
  }

  try {
    const user = await db.get('SELECT * FROM users WHERE id = ?', [userId]);

    // Validation for leave balance
    if (leave_type === 'Annual Leave' && user.annual_leave_balance < duration) {
      return res.status(400).json({ 
        error: `Insufficient Annual Leave balance. Requested: ${duration} days, Available: ${user.annual_leave_balance} days` 
      });
    }

    if (leave_type === 'Sick Leave' && user.sick_leave_balance < duration) {
      return res.status(400).json({ 
        error: `Insufficient Sick Leave balance. Requested: ${duration} days, Available: ${user.sick_leave_balance} days` 
      });
    }

    // Auto-approve or pre-approve depending on the role
    // HR/Management applies -> Admin or self-acknowledged. Let's make it Pending for approvals,
    // but Staff is definitely Pending.
    let status = 'Pending';
    if (req.user.role === 'Admin') {
      status = 'Approved'; // Admin leave is auto-approved/self-acknowledged
    }

    const result = await db.run(
      `INSERT INTO leave_applications (user_id, leave_type, start_date, end_date, reason, status, attachment_path) 
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [userId, leave_type, start_date, end_date, reason, status, attachmentPath]
    );

    // If auto-approved, deduct balances immediately
    if (status === 'Approved') {
      if (leave_type === 'Annual Leave') {
        await db.run('UPDATE users SET annual_leave_balance = annual_leave_balance - ? WHERE id = ?', [duration, userId]);
      } else if (leave_type === 'Sick Leave') {
        await db.run('UPDATE users SET sick_leave_balance = sick_leave_balance - ? WHERE id = ?', [duration, userId]);
      }
    }

    // Trigger Notification Simulation to Management and HR (including WhatsApp & Email)
    const reviewers = await db.all("SELECT id, name, email, mobile, role FROM users WHERE role IN ('HR', 'Management', 'Admin')");
    const simulatedNotifications = [];
    
    for (const rev of reviewers) {
      const whatsAppMsg = `[WHATSAPP SIMULATION] Sent to ${rev.role} (${rev.name} - ${rev.mobile || '+6012-0000000'}): "New ${leave_type} request submitted by ${user.name} for ${start_date} to ${end_date} (Duration: ${duration} days). Status: Pending Approval."`;
      const emailMsg = `[EMAIL SIMULATION] Sent to ${rev.role} (${rev.name} - ${rev.email || 'hr@jpsb.com.my'}): "Subject: New Leave Request Pending - ${user.name}. Details: ${reason || 'No reason provided'}."`;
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
      message: status === 'Approved' ? 'Leave approved and recorded' : 'Leave application submitted successfully',
      application: {
        id: result.lastID,
        leave_type,
        start_date,
        end_date,
        reason,
        status,
        duration,
        attachment_path: attachmentPath
      },
      simulatedNotifications
    });
  } catch (err) {
    console.error('Error applying for leave:', err);
    res.status(500).json({ error: 'Failed to submit leave application' });
  }
});

// GET /api/leave/applications - Get applications (Management, HR, and Admin only)
router.get('/applications', authenticateToken, roleGuard(['Management', 'HR', 'Admin']), async (req, res) => {
  const { role } = req.user;

  try {
    let applications = [];

    // Filter view based on role
    if (role === 'Admin') {
      // Admin sees ALL applications
      applications = await db.all(`
        SELECT l.*, u.name as employee_name, u.role as employee_role, u.annual_leave_balance, u.sick_leave_balance, u.email as employee_email, u.mobile as employee_mobile
        FROM leave_applications l
        JOIN users u ON l.user_id = u.id
        ORDER BY l.created_at DESC
      `);
    } else if (role === 'HR') {
      // HR receives all applications for acknowledgement (read-only approval view)
      applications = await db.all(`
        SELECT l.*, u.name as employee_name, u.role as employee_role, u.annual_leave_balance, u.sick_leave_balance, u.email as employee_email, u.mobile as employee_mobile
        FROM leave_applications l
        JOIN users u ON l.user_id = u.id
        ORDER BY l.created_at DESC
      `);
    } else if (role === 'Management') {
      // Management approves or rejects applications from Staff (or can view HR/Management if needed, let's show Staff applications)
      applications = await db.all(`
        SELECT l.*, u.name as employee_name, u.role as employee_role, u.annual_leave_balance, u.sick_leave_balance, u.email as employee_email, u.mobile as employee_mobile
        FROM leave_applications l
        JOIN users u ON l.user_id = u.id
        WHERE u.role = 'Staff' OR u.id = ?
        ORDER BY l.created_at DESC
      `, [req.user.id]);
    }

    res.json({ applications });
  } catch (err) {
    console.error('Error fetching applications queue:', err);
    res.status(500).json({ error: 'Failed to retrieve applications queue' });
  }
});

// POST /api/leave/:id/status - Approve or reject leave application
router.post('/:id/status', authenticateToken, roleGuard(['Management', 'Admin']), async (req, res) => {
  const { id } = req.params;
  const { status } = req.body; // 'Approved' or 'Rejected'

  if (!['Approved', 'Rejected'].includes(status)) {
    return res.status(400).json({ error: 'Invalid status update. Must be Approved or Rejected' });
  }

  try {
    const leave = await db.get('SELECT * FROM leave_applications WHERE id = ?', [id]);
    if (!leave) {
      return res.status(404).json({ error: 'Leave application not found' });
    }

    if (leave.status !== 'Pending') {
      return res.status(400).json({ error: `This application has already been ${leave.status.toLowerCase()}` });
    }

    const duration = getDurationInDays(leave.start_date, leave.end_date);
    const applicant = await db.get('SELECT * FROM users WHERE id = ?', [leave.user_id]);

    // If approving, make sure the user still has enough balance
    if (status === 'Approved') {
      if (leave.leave_type === 'Annual Leave' && applicant.annual_leave_balance < duration) {
        return res.status(400).json({ 
          error: `Cannot approve. User has insufficient Annual Leave balance (${applicant.annual_leave_balance} days available, requested ${duration} days)` 
        });
      }

      if (leave.leave_type === 'Sick Leave' && applicant.sick_leave_balance < duration) {
        return res.status(400).json({ 
          error: `Cannot approve. User has insufficient Sick Leave balance (${applicant.sick_leave_balance} days available, requested ${duration} days)` 
        });
      }

      // Deduct balance
      if (leave.leave_type === 'Annual Leave') {
        await db.run(
          'UPDATE users SET annual_leave_balance = annual_leave_balance - ? WHERE id = ?',
          [duration, leave.user_id]
        );
      } else if (leave.leave_type === 'Sick Leave') {
        await db.run(
          'UPDATE users SET sick_leave_balance = sick_leave_balance - ? WHERE id = ?',
          [duration, leave.user_id]
        );
      }
    }

    // Update application status
    await db.run('UPDATE leave_applications SET status = ? WHERE id = ?', [status, id]);

    // Trigger Notification Simulation to Applicant Staff (including WhatsApp & Email)
    const whatsAppMsg = `[WHATSAPP SIMULATION] Sent to Staff (${applicant.name} - ${applicant.mobile || '+6012-0000000'}): "Your Leave Application for ${leave.start_date} to ${leave.end_date} has been ${status} by ${req.user.name}."`;
    const emailMsg = `[EMAIL SIMULATION] Sent to Staff (${applicant.name} - ${applicant.email || 'staff@jpsb.com.my'}): "Subject: Leave Application ${status} - JPSB HR Portal. Your request has been successfully processed."`;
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
      message: `Leave application successfully ${status.toLowerCase()}`,
      leave_id: id,
      status: status,
      duration: duration,
      simulatedNotifications
    });
  } catch (err) {
    console.error('Error updating leave status:', err);
    res.status(500).json({ error: 'Failed to update leave status' });
  }
});

module.exports = router;

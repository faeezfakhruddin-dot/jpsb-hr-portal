const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const xlsx = require('xlsx');
const db = require('../database');
const { authenticateToken, roleGuard } = require('../middleware/auth');

// Ensure upload directory exists
const uploadDir = path.join(__dirname, '..', 'uploads', 'selfies');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Multer storage configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, `selfie-${req.user.id}-${uniqueSuffix}${path.extname(file.originalname) || '.png'}`);
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 } // 5MB limit
});

// Helper function to format decimal hours to HH:MM
const formatHours = (decimalHours) => {
  if (!decimalHours || isNaN(decimalHours)) return '0h 0m';
  const hrs = Math.floor(decimalHours);
  const mins = Math.round((decimalHours - hrs) * 60);
  return `${hrs}h ${mins}m`;
};

// POST /api/attendance/clock-in
router.post('/clock-in', authenticateToken, upload.single('selfie'), async (req, res) => {
  const { location, date, time } = req.body; // client sends coordinates and timestamp details
  const userId = req.user.id;
  const today = date || new Date().toISOString().split('T')[0];
  const clockInTime = time || new Date().toLocaleTimeString('en-US', { hour12: false });
  const selfiePath = req.file ? `/uploads/selfies/${req.file.filename}` : null;

  if (!selfiePath) {
    return res.status(400).json({ error: 'Selfie photo capture is required to clock in' });
  }

  try {
    // Check if user already clocked in today
    const existing = await db.get(
      'SELECT id FROM attendance WHERE user_id = ? AND date = ?',
      [userId, today]
    );

    if (existing) {
      return res.status(400).json({ error: 'You have already clocked in for today' });
    }

    // Insert new attendance log
    await db.run(
      `INSERT INTO attendance (user_id, date, clock_in, clock_in_selfie, clock_in_location) 
       VALUES (?, ?, ?, ?, ?)`,
      [userId, today, clockInTime, selfiePath, location || 'Unknown']
    );

    res.status(201).json({
      message: 'Clocked in successfully',
      clock_in: clockInTime,
      selfie: selfiePath
    });
  } catch (err) {
    console.error('Error clocking in:', err);
    res.status(500).json({ error: 'Clock in failed' });
  }
});

// POST /api/attendance/clock-out
router.post('/clock-out', authenticateToken, upload.single('selfie'), async (req, res) => {
  const { location, date, time } = req.body;
  const userId = req.user.id;
  const today = date || new Date().toISOString().split('T')[0];
  const clockOutTime = time || new Date().toLocaleTimeString('en-US', { hour12: false });
  const selfiePath = req.file ? `/uploads/selfies/${req.file.filename}` : null;

  if (!selfiePath) {
    return res.status(400).json({ error: 'Selfie photo capture is required to clock out' });
  }

  try {
    // Fetch clock-in record for today
    const attendance = await db.get(
      'SELECT * FROM attendance WHERE user_id = ? AND date = ?',
      [userId, today]
    );

    if (!attendance) {
      return res.status(400).json({ error: 'You must clock in first before clocking out' });
    }

    if (attendance.clock_out) {
      return res.status(400).json({ error: 'You have already clocked out for today' });
    }

    // Calculate hours worked
    const parseTime = (timeStr) => {
      const [hrs, mins, secs] = timeStr.split(':').map(Number);
      const d = new Date();
      d.setHours(hrs, mins, secs || 0, 0);
      return d.getTime();
    };

    const inMs = parseTime(attendance.clock_in);
    const outMs = parseTime(clockOutTime);
    let diffMs = outMs - inMs;

    // Handle edge case where clock out is past midnight
    if (diffMs < 0) {
      diffMs += 24 * 60 * 60 * 1000;
    }

    const hoursWorked = +(diffMs / (1000 * 60 * 60)).toFixed(2);

    // Calculate if any approved overtime applies to this date
    const otLog = await db.get(
      `SELECT hours FROM overtime_logs 
       WHERE user_id = ? AND date = ? AND status = 'Approved'`,
      [userId, today]
    );
    const overtimeHours = otLog ? otLog.hours : 0;

    // Update attendance log
    await db.run(
      `UPDATE attendance 
       SET clock_out = ?, clock_out_selfie = ?, clock_out_location = ?, hours_worked = ?, overtime_hours = ? 
       WHERE id = ?`,
      [clockOutTime, selfiePath, location || 'Unknown', hoursWorked, overtimeHours, attendance.id]
    );

    res.json({
      message: 'Clocked out successfully',
      clock_out: clockOutTime,
      hours_worked: hoursWorked,
      overtime_hours: overtimeHours,
      selfie: selfiePath
    });
  } catch (err) {
    console.error('Error clocking out:', err);
    res.status(500).json({ error: 'Clock out failed' });
  }
});

// GET /api/attendance/my-history
router.get('/my-history', authenticateToken, async (req, res) => {
  try {
    const history = await db.all(
      `SELECT a.*, o.hours as log_overtime_hours, o.status as ot_status 
       FROM attendance a
       LEFT JOIN overtime_logs o ON a.user_id = o.user_id AND a.date = o.date
       WHERE a.user_id = ? 
       ORDER BY a.date DESC`,
      [req.user.id]
    );
    res.json({ history });
  } catch (err) {
    console.error('Error fetching personal attendance:', err);
    res.status(500).json({ error: 'Failed to retrieve attendance history' });
  }
});

// GET /api/attendance/logs - Filter and search logs (Management & HR only)
router.get('/logs', authenticateToken, roleGuard(['Management', 'HR', 'Admin']), async (req, res) => {
  const { name, start_date, end_date, userIds } = req.query;

  let query = `
    SELECT a.*, u.name as employee_name, u.role as employee_role, o.hours as overtime_logged
    FROM attendance a
    JOIN users u ON a.user_id = u.id
    LEFT JOIN overtime_logs o ON a.user_id = o.user_id AND a.date = o.date
    WHERE 1=1
  `;
  const params = [];

  if (userIds && userIds.trim() !== '') {
    const ids = userIds.split(',').map(Number).filter(id => !isNaN(id));
    if (ids.length > 0) {
      query += ` AND u.id IN (${ids.map(() => '?').join(',')})`;
      params.push(...ids);
    }
  } else if (name) {
    query += ` AND u.name LIKE ?`;
    params.push(`%${name}%`);
  }
  if (start_date) {
    query += ` AND a.date >= ?`;
    params.push(start_date);
  }
  if (end_date) {
    query += ` AND a.date <= ?`;
    params.push(end_date);
  }

  query += ` ORDER BY a.date DESC, a.clock_in DESC`;

  try {
    const logs = await db.all(query, params);
    res.json({ logs });
  } catch (err) {
    console.error('Error fetching attendance logs:', err);
    res.status(500).json({ error: 'Failed to retrieve attendance logs' });
  }
});

// GET /api/attendance/export - Export logs to Excel
router.get('/export', authenticateToken, roleGuard(['Management', 'HR', 'Admin']), async (req, res) => {
  const { name, start_date, end_date, userIds } = req.query;

  let query = `
    SELECT u.name as employee_name, a.date, a.clock_in, a.clock_out, 
           a.clock_in_location, a.clock_out_location, a.hours_worked, 
           COALESCE(o.hours, 0) as overtime_hours, o.status as overtime_status
    FROM users u
    LEFT JOIN attendance a ON u.id = a.user_id
  `;
  const params = [];

  if (start_date) {
    query += ` AND a.date >= ?`;
    params.push(start_date);
  }
  if (end_date) {
    query += ` AND a.date <= ?`;
    params.push(end_date);
  }

  query += `
    LEFT JOIN overtime_logs o ON u.id = o.user_id AND a.date = o.date
    WHERE 1=1
  `;

  if (userIds && userIds.trim() !== '') {
    const ids = userIds.split(',').map(Number).filter(id => !isNaN(id));
    if (ids.length > 0) {
      query += ` AND u.id IN (${ids.map(() => '?').join(',')})`;
      params.push(...ids);
    }
  } else if (name) {
    query += ` AND u.name LIKE ?`;
    params.push(`%${name}%`);
  }

  query += ` ORDER BY a.date DESC, u.name ASC`;

  try {
    const logs = await db.all(query, params);

    // Map logs to clean Excel rows
    const excelRows = logs.map(row => {
      const location = row.date 
        ? `In: ${row.clock_in_location || 'Unknown'}\nOut: ${row.clock_out_location || 'Unknown'}`
        : 'No Record';
      const otApproved = row.overtime_status === 'Approved' ? row.overtime_hours : 0;
      return {
        'Employee Name': row.employee_name,
        'Date': row.date || 'No Record',
        'Clock In': row.clock_in || '-',
        'Clock Out': row.clock_out || '-',
        'Location Logs': location,
        'Hours Worked': row.hours_worked ? `${row.hours_worked} hrs` : '0 hrs',
        'Approved Overtime (hrs)': otApproved
      };
    });

    const wb = xlsx.utils.book_new();
    const ws = xlsx.utils.json_to_sheet(excelRows);

    // Apply some formatting width sizing
    const wscols = [
      { wch: 20 }, // Name
      { wch: 12 }, // Date
      { wch: 12 }, // In
      { wch: 12 }, // Out
      { wch: 40 }, // Location
      { wch: 15 }, // Hours
      { wch: 22 }  // Overtime
    ];
    ws['!cols'] = wscols;

    xlsx.utils.book_append_sheet(wb, ws, 'Attendance Logs');

    const buffer = xlsx.write(wb, { type: 'buffer', bookType: 'xlsx' });

    res.setHeader('Content-Disposition', 'attachment; filename="attendance_records.xlsx"');
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.send(buffer);
  } catch (err) {
    console.error('Error exporting attendance logs:', err);
    res.status(500).json({ error: 'Excel export failed' });
  }
});

module.exports = router;

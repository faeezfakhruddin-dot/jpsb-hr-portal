const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const { initDb } = require('./database');

// Import routes
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const attendanceRoutes = require('./routes/attendance');
const leaveRoutes = require('./routes/leave');
const overtimeRoutes = require('./routes/overtime');

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS
app.use(cors({
  origin: '*', // In production, replace with actual frontend domain
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

// Create uploads folder structures if they don't exist
const uploadPaths = [
  path.join(__dirname, 'uploads'),
  path.join(__dirname, 'uploads', 'selfies'),
  path.join(__dirname, 'uploads', 'attachments')
];

uploadPaths.forEach((dir) => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

// Serve uploaded files statically
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Mount API routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/leave', leaveRoutes);
app.use('/api/overtime', overtimeRoutes);

// Simple healthcheck route
app.get('/health', (req, res) => {
  res.json({ status: 'OK', message: 'HR Management Server is running smoothly' });
});

// Serve built frontend assets in production (if folder exists)
const clientBuildPath = path.join(__dirname, '../client/dist');
if (fs.existsSync(clientBuildPath)) {
  console.log(`✨ Production build found. Serving frontend from: ${clientBuildPath}`);
  app.use(express.static(clientBuildPath));
  app.get('*', (req, res) => {
    res.sendFile(path.join(clientBuildPath, 'index.html'));
  });
}

// Initialize database and start listening
const startServer = async () => {
  try {
    await initDb();
    app.listen(PORT, () => {
      console.log(`=========================================`);
      console.log(`🚀 HR Management Server running on port ${PORT}`);
      console.log(`📂 Selfie directory: ${path.join(__dirname, 'uploads', 'selfies')}`);
      console.log(`📂 Attachment directory: ${path.join(__dirname, 'uploads', 'attachments')}`);
      console.log(`=========================================`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
};

startServer();

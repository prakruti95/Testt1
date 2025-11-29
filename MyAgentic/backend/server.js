// Main server file - Express server setup

require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

// Import routes
const coursesRoute = require('./routes/courses');
const recommendRoute = require('./routes/recommend');
const enrollRoute = require('./routes/enroll');
const infoRoute = require('./routes/info');
const chatRoute = require('./routes/chat');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware - parse JSON and enable CORS
app.use(cors());
app.use(express.json());

// Connect to MongoDB
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/student_courses')
  .then(() => console.log('✅ MongoDB connected'))
  .catch(err => console.error('❌ MongoDB error:', err));

// API routes
app.use('/api/courses', coursesRoute);
app.use('/api/recommend', recommendRoute);
app.use('/api/enroll', enrollRoute);
app.use('/api/info', infoRoute);
app.use('/api/chat', chatRoute);

// Health check endpoint
app.get('/', (req, res) => {
  res.json({ message: 'Student Course API is running' });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});


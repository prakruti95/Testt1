// Route handler for listing all courses

const express = require('express');
const router = express.Router();
const Course = require('../model/Course');

// GET /api/courses - List all courses
router.get('/', async (req, res) => {
  try {
    // Find all courses from database
    const courses = await Course.find({}).sort({ name: 1 });
    
    res.json({
      success: true,
      count: courses.length,
      courses: courses
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching courses',
      error: error.message
    });
  }
});

module.exports = router;


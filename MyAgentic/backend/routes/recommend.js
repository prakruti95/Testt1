// Route handler for course recommendations using AI

const express = require('express');
const router = express.Router();
const { getRecommendations } = require('../agent/courseAgent');
const Student = require('../model/Student');

// POST /api/recommend - Get AI-powered course recommendations
router.post('/', async (req, res) => {
  try {
    const { name, interests, level } = req.body;
    
    // Basic validation
    if (!name || !interests || !Array.isArray(interests)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide name and interests array'
      });
    }
    
    // Create or find student
    let student = await Student.findOne({ email: `${name.toLowerCase()}@example.com` });
    if (!student) {
      student = await Student.create({
        name: name,
        email: `${name.toLowerCase()}@example.com`,
        interests: interests,
        level: level || 'Beginner'
      });
    } else {
      // Update interests if student exists
      student.interests = interests;
      student.level = level || student.level;
      await student.save();
    }
    
    // Get AI recommendations
    const studentProfile = {
      name: student.name,
      interests: student.interests,
      level: student.level
    };
    
    const recommendations = await getRecommendations(studentProfile);
    
    res.json({
      success: true,
      student: {
        name: student.name,
        interests: student.interests,
        level: student.level
      },
      recommendations: recommendations
    });
    
  } catch (error) {
    console.error('Recommendation error:', error);
    res.status(500).json({
      success: false,
      message: 'Error getting recommendations',
      error: error.message
    });
  }
});

module.exports = router;


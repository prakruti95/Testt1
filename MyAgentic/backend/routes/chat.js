// Route handler for chat messages

const express = require('express');
const router = express.Router();
const { processChatMessage, getRecommendationsFromChat, processEnrollment } = require('../agent/chatAgent');
const Course = require('../model/Course');

// POST /api/chat - Process chat message
router.post('/', async (req, res) => {
  try {
    const { message, conversationHistory } = req.body;
    
    if (!message) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a message'
      });
    }

    // Process the chat message
    const response = await processChatMessage(message, conversationHistory || []);
    
    res.json({
      success: true,
      response: response.message,
      type: response.type
    });
    
  } catch (error) {
    console.error('Chat error:', error);
    res.status(500).json({
      success: false,
      message: 'Error processing chat message',
      error: error.message
    });
  }
});

// POST /api/chat/recommend - Get recommendations from chat
router.post('/recommend', async (req, res) => {
  try {
    const { message, studentName } = req.body;
    
    const recommendations = await getRecommendationsFromChat(message, studentName);
    
    res.json({
      success: true,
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

// POST /api/chat/enroll - Process enrollment from chat
router.post('/enroll', async (req, res) => {
  try {
    const { message } = req.body;
    
    if (!message) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a message with enrollment details'
      });
    }
    
    const allCourses = await Course.find({});
    const result = await processEnrollment(message, allCourses);
    
    res.json({
      success: true,
      response: result.message,
      type: result.type
    });
    
  } catch (error) {
    console.error('Enrollment error:', error);
    res.status(500).json({
      success: false,
      message: 'Error processing enrollment',
      error: error.message
    });
  }
});

module.exports = router;


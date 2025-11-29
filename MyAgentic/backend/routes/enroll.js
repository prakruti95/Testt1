// Route handler for enrolling students in courses

const express = require('express');
const router = express.Router();
const Enrollment = require('../model/Enrollment');
const Student = require('../model/Student');
const Course = require('../model/Course');

// POST /api/enroll - Enroll a student in a course
router.post('/', async (req, res) => {
  try {
    const { studentId, courseId } = req.body;
    
    // Basic validation
    if (!studentId || !courseId) {
      return res.status(400).json({
        success: false,
        message: 'Please provide studentId and courseId'
      });
    }
    
    // Check if student exists
    const student = await Student.findById(studentId);
    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found'
      });
    }
    
    // Check if course exists
    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found'
      });
    }
    
    // Check if already enrolled
    const existingEnrollment = await Enrollment.findOne({
      studentId: studentId,
      courseId: courseId
    });
    
    if (existingEnrollment) {
      return res.status(400).json({
        success: false,
        message: 'Student already enrolled in this course'
      });
    }
    
    // Create enrollment
    const enrollment = await Enrollment.create({
      studentId: studentId,
      courseId: courseId
    });
    
    // Populate references to get full details
    await enrollment.populate('studentId');
    await enrollment.populate('courseId');
    
    res.json({
      success: true,
      message: 'Enrollment successful',
      enrollment: {
        id: enrollment._id,
        student: {
          id: enrollment.studentId._id,
          name: enrollment.studentId.name
        },
        course: {
          id: enrollment.courseId._id,
          name: enrollment.courseId.name,
          slug: enrollment.courseId.slug
        },
        enrolledAt: enrollment.enrolledAt
      }
    });
    
  } catch (error) {
    console.error('Enrollment error:', error);
    res.status(500).json({
      success: false,
      message: 'Error enrolling student',
      error: error.message
    });
  }
});

module.exports = router;


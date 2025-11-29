// Student model - stores student information

const mongoose = require('mongoose');

const studentSchema = new mongoose.Schema({
  // Student name
  name: {
    type: String,
    required: true
  },
  
  // Student email
  email: {
    type: String,
    required: true,
    unique: true
  },
  
  // Student mobile number
  mobile: {
    type: String,
    required: false
  },
  
  // Student interests (array of strings)
  interests: [{
    type: String
  }],
  
  // Student's current level (e.g., "Beginner", "Intermediate")
  level: {
    type: String,
    default: 'Beginner'
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Student', studentSchema);


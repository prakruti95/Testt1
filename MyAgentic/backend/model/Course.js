// Course model - defines course structure in database

const mongoose = require('mongoose');

const courseSchema = new mongoose.Schema({
  // Course name
  name: {
    type: String,
    required: true
  },
  
  // Short identifier for course (used in URLs)
  slug: {
    type: String,
    required: true,
    unique: true
  },
  
  // Course description
  description: {
    type: String,
    required: true
  },
  
  // Category (e.g., "Programming", "Design")
  category: {
    type: String,
    required: true
  },
  
  // Course duration in hours
  duration: {
    type: Number,
    required: true
  },
  
  // Price in rupees
  price: {
    type: Number,
    required: true
  }
}, {
  timestamps: true // Automatically adds createdAt and updatedAt
});

module.exports = mongoose.model('Course', courseSchema);


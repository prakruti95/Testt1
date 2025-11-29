// Database seed script - adds sample courses and students

require('dotenv').config();
const mongoose = require('mongoose');
const Course = require('../model/Course');
const Student = require('../model/Student');
const Enrollment = require('../model/Enrollment');

// Connect to MongoDB
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/student_courses')
  .then(() => console.log('✅ Connected to MongoDB'))
  .catch(err => console.error('❌ MongoDB connection error:', err));

// Sample courses data
const coursesData = [
  {
    name: 'JavaScript Fundamentals',
    slug: 'js-fundamentals',
    description: 'Learn the basics of JavaScript programming',
    category: 'Programming',
    duration: 40,
    price: 5000
  },
  {
    name: 'React Development',
    slug: 'react-dev',
    description: 'Build modern web apps with React',
    category: 'Programming',
    duration: 60,
    price: 8000
  },
  {
    name: 'Web Design Basics',
    slug: 'web-design',
    description: 'Learn HTML, CSS, and responsive design',
    category: 'Design',
    duration: 30,
    price: 4000
  },
  {
    name: 'Node.js Backend',
    slug: 'nodejs-backend',
    description: 'Server-side development with Node.js',
    category: 'Programming',
    duration: 50,
    price: 7000
  },
  {
    name: 'MongoDB Database',
    slug: 'mongodb-db',
    description: 'Learn NoSQL database management',
    category: 'Database',
    duration: 35,
    price: 4500
  },
  {
    name: 'UI/UX Design',
    slug: 'ui-ux-design',
    description: 'Create beautiful user interfaces',
    category: 'Design',
    duration: 45,
    price: 6000
  }
];

// Sample students data
const studentsData = [
  {
    name: 'Raj Patel',
    email: 'raj.patel@example.com',
    mobile: '9876543210',
    interests: ['Programming', 'Web Development'],
    level: 'Beginner'
  },
  {
    name: 'Priya Shah',
    email: 'priya.shah@example.com',
    mobile: '9876543211',
    interests: ['Design', 'UI/UX'],
    level: 'Intermediate'
  }
];

// Seed function
async function seed() {
  try {
    // Clear existing data (optional - comment out if you want to keep existing data)
    await Course.deleteMany({});
    await Student.deleteMany({});
    await Enrollment.deleteMany({});
    console.log('🗑️  Cleared existing data');
    
    // Insert courses
    const courses = await Course.insertMany(coursesData);
    console.log(`✅ Inserted ${courses.length} courses`);
    
    // Insert students
    const students = await Student.insertMany(studentsData);
    console.log(`✅ Inserted ${students.length} students`);
    
    // Create sample enrollment (Raj enrolled in JS Fundamentals)
    await Enrollment.create({
      studentId: students[0]._id,
      courseId: courses[0]._id
    });
    console.log('✅ Created sample enrollment');
    
    console.log('\n🎉 Seed completed successfully!');
    console.log('\nSample data:');
    console.log(`- Courses: ${courses.length}`);
    console.log(`- Students: ${students.length}`);
    console.log(`- Enrollments: 1`);
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Seed error:', error);
    process.exit(1);
  }
}

// Run seed function
seed();


// Quick script to get student IDs for testing enrollment

const mongoose = require('mongoose');
const Student = require('./model/Student');

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/student_courses')
  .then(async () => {
    const students = await Student.find({});
    console.log('\n=== Student IDs for Enrollment Testing ===\n');
    students.forEach(s => {
      console.log(`Name: ${s.name}`);
      console.log(`ID: ${s._id}`);
      console.log('---');
    });
    process.exit(0);
  })
  .catch(err => {
    console.error('Error:', err);
    process.exit(1);
  });



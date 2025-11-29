// Component to display list of all courses

import React, { useState, useEffect } from 'react';
import { Card, Row, Col, Button, Alert, Spinner } from 'react-bootstrap';

function CourseList() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [enrollStatus, setEnrollStatus] = useState({});

  // Fetch courses when component loads
  useEffect(() => {
    fetchCourses();
  }, []);

  // Function to fetch all courses from API
  const fetchCourses = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/courses');
      const data = await response.json();
      
      if (data.success) {
        setCourses(data.courses);
      } else {
        setError(data.message);
      }
    } catch (err) {
      setError('Failed to load courses');
    } finally {
      setLoading(false);
    }
  };

  // Function to enroll in a course
  const handleEnroll = async (courseId) => {
    // For demo: use first student ID from seed data
    const studentId = prompt('Enter Student ID (from database):');
    
    if (!studentId) return;

    try {
      setEnrollStatus({ [courseId]: 'enrolling' });
      
      const response = await fetch('/api/enroll', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          studentId: studentId,
          courseId: courseId
        })
      });

      const data = await response.json();
      
      if (data.success) {
        setEnrollStatus({ [courseId]: 'success' });
        alert('Enrollment successful!');
      } else {
        setEnrollStatus({ [courseId]: 'error' });
        alert('Error: ' + data.message);
      }
    } catch (err) {
      setEnrollStatus({ [courseId]: 'error' });
      alert('Failed to enroll');
    }
  };

  if (loading) {
    return (
      <div className="text-center mt-5">
        <Spinner animation="border" role="status">
          <span className="visually-hidden">Loading...</span>
        </Spinner>
      </div>
    );
  }

  if (error) {
    return <Alert variant="danger">{error}</Alert>;
  }

  return (
    <div>
      <h2 className="mb-4">All Courses</h2>
      
      <Row>
        {courses.map(course => (
          <Col md={6} lg={4} key={course._id} className="mb-4">
            <Card>
              <Card.Body>
                <Card.Title>{course.name}</Card.Title>
                <Card.Subtitle className="mb-2 text-muted">
                  {course.category}
                </Card.Subtitle>
                <Card.Text>{course.description}</Card.Text>
                <Card.Text>
                  <small>
                    Duration: {course.duration} hours<br />
                    Price: ₹{course.price}
                  </small>
                </Card.Text>
                <Button
                  variant="primary"
                  onClick={() => handleEnroll(course._id)}
                  disabled={enrollStatus[course._id] === 'enrolling'}
                >
                  {enrollStatus[course._id] === 'enrolling' ? 'Enrolling...' : 'Enroll'}
                </Button>
                {enrollStatus[course._id] === 'success' && (
                  <span className="ms-2 text-success">✓ Enrolled</span>
                )}
              </Card.Body>
            </Card>
          </Col>
        ))}
      </Row>
      
      {courses.length === 0 && (
        <Alert variant="info">No courses available</Alert>
      )}
    </div>
  );
}

export default CourseList;


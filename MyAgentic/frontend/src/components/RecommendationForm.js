// Component for getting AI-powered course recommendations

import React, { useState } from 'react';
import { Card, Form, Button, Alert, Spinner } from 'react-bootstrap';

function RecommendationForm() {
  const [name, setName] = useState('');
  const [interests, setInterests] = useState('');
  const [level, setLevel] = useState('Beginner');
  const [recommendations, setRecommendations] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!name || !interests) {
      setError('Please fill all fields');
      return;
    }

    // Convert interests string to array (split by comma)
    const interestsArray = interests.split(',').map(i => i.trim()).filter(i => i);

    try {
      setLoading(true);
      setError(null);
      setRecommendations(null);

      const response = await fetch('/api/recommend', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name: name,
          interests: interestsArray,
          level: level
        })
      });

      const data = await response.json();

      if (data.success) {
        setRecommendations(data);
      } else {
        setError(data.message || 'Failed to get recommendations');
      }
    } catch (err) {
      setError('Error connecting to server');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h2 className="mb-4">Get Course Recommendations</h2>
      
      <Card className="mb-4">
        <Card.Body>
          <Form onSubmit={handleSubmit}>
            <Form.Group className="mb-3">
              <Form.Label>Student Name</Form.Label>
              <Form.Control
                type="text"
                placeholder="Enter your name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label>Interests (comma-separated)</Form.Label>
              <Form.Control
                type="text"
                placeholder="e.g., Programming, Design, Web Development"
                value={interests}
                onChange={(e) => setInterests(e.target.value)}
                required
              />
              <Form.Text className="text-muted">
                Separate multiple interests with commas
              </Form.Text>
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label>Level</Form.Label>
              <Form.Select
                value={level}
                onChange={(e) => setLevel(e.target.value)}
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </Form.Select>
            </Form.Group>

            <Button variant="primary" type="submit" disabled={loading}>
              {loading ? (
                <>
                  <Spinner animation="border" size="sm" className="me-2" />
                  Getting Recommendations...
                </>
              ) : (
                'Get Recommendations'
              )}
            </Button>
          </Form>
        </Card.Body>
      </Card>

      {error && <Alert variant="danger">{error}</Alert>}

      {recommendations && (
        <Card>
          <Card.Header>
            <h4>Recommended Courses</h4>
            <small>
              For: {recommendations.student.name} | 
              Interests: {recommendations.student.interests.join(', ')} | 
              Level: {recommendations.student.level}
            </small>
          </Card.Header>
          <Card.Body>
            {recommendations.recommendations.map((course, index) => (
              <Card key={index} className="mb-3">
                <Card.Body>
                  <Card.Title>{course.name}</Card.Title>
                  <Card.Text>
                    <strong>Category:</strong> {course.category}<br />
                    <strong>Duration:</strong> {course.duration} hours<br />
                    <strong>Price:</strong> ₹{course.price}<br />
                    <strong>Reason:</strong> {course.reason}
                  </Card.Text>
                </Card.Body>
              </Card>
            ))}
          </Card.Body>
        </Card>
      )}
    </div>
  );
}

export default RecommendationForm;


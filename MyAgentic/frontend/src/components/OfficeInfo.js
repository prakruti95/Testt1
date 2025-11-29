// Component to display office address and batch timings

import React, { useState, useEffect } from 'react';
import { Card, Alert, Spinner } from 'react-bootstrap';

function OfficeInfo() {
  const [info, setInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Fetch office info when component loads
  useEffect(() => {
    fetchInfo();
  }, []);

  // Function to fetch office information from API
  const fetchInfo = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/info');
      const data = await response.json();
      
      if (data.success) {
        setInfo(data);
      } else {
        setError(data.message);
      }
    } catch (err) {
      setError('Failed to load office info');
    } finally {
      setLoading(false);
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

  if (!info) {
    return <Alert variant="info">No information available</Alert>;
  }

  return (
    <div>
      <h2 className="mb-4">Office Information</h2>
      
      <Card className="mb-4">
        <Card.Header>
          <h4>Office Address</h4>
        </Card.Header>
        <Card.Body>
          <p><strong>Street:</strong> {info.officeAddress.street}</p>
          <p><strong>City:</strong> {info.officeAddress.city}</p>
          <p><strong>State:</strong> {info.officeAddress.state}</p>
          <p><strong>Pincode:</strong> {info.officeAddress.pincode}</p>
          <hr />
          <p><strong>Full Address:</strong></p>
          <p className="lead">{info.officeAddress.fullAddress}</p>
        </Card.Body>
      </Card>

      <Card>
        <Card.Header>
          <h4>Batch Timings</h4>
        </Card.Header>
        <Card.Body>
          <p><strong>Morning Batch:</strong> {info.batchTimings.morning}</p>
          <p><strong>Afternoon Batch:</strong> {info.batchTimings.afternoon}</p>
          <p><strong>Evening Batch:</strong> {info.batchTimings.evening}</p>
          <hr />
          <p className="text-muted"><em>{info.batchTimings.note}</em></p>
        </Card.Body>
      </Card>
    </div>
  );
}

export default OfficeInfo;


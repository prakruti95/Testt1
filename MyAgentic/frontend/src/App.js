// Main App component - ChatBot interface

import React from 'react';
import { Container, Navbar } from 'react-bootstrap';
import ChatBot from './components/ChatBot';

function App() {
  return (
    <div className="App">
      {/* Navigation bar */}
      <Navbar bg="primary" variant="dark" expand="lg">
        <Container>
          <Navbar.Brand>🤖 AI Course Advisor Chatbot</Navbar.Brand>
        </Container>
      </Navbar>

      {/* Main content area - ChatBot */}
      <Container className="mt-4" style={{ height: '85vh' }}>
        <ChatBot />
      </Container>
    </div>
  );
}

export default App;


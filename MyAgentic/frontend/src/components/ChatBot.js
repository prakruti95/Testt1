// ChatBot component - conversational AI interface

import React, { useState, useRef, useEffect } from 'react';
import { Card, Form, Button, InputGroup } from 'react-bootstrap';

function ChatBot() {
  const [messages, setMessages] = useState([
    {
      type: 'bot',
      text: 'Hello! I\'m your course advisor. I can help you:\n• List all available courses\n• Get course recommendations\n• Enroll in courses\n• Get office information\n\nHow can I help you today?'
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  // Auto scroll to bottom when new message arrives
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Send message to chatbot
  const handleSend = async (e) => {
    e.preventDefault();
    
    if (!input.trim() || loading) return;

    const userMessage = input.trim();
    setInput('');
    
    // Add user message to chat
    setMessages(prev => [...prev, { type: 'user', text: userMessage }]);
    setLoading(true);

    try {
      // Build conversation history
      const conversationHistory = messages
        .filter(m => m.type !== 'system')
        .map((m, i) => ({
          user: m.type === 'user' ? m.text : '',
          assistant: m.type === 'bot' ? m.text : ''
        }))
        .filter(h => h.user || h.assistant)
        .slice(-5); // Keep last 5 exchanges

      // Call chat API
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          message: userMessage,
          conversationHistory: conversationHistory
        })
      });

      const data = await response.json();

      if (data.success) {
        // Add bot response
        setMessages(prev => [...prev, { 
          type: 'bot', 
          text: data.response 
        }]);
      } else {
        setMessages(prev => [...prev, { 
          type: 'bot', 
          text: 'Sorry, I encountered an error. Please try again.' 
        }]);
      }
    } catch (error) {
      setMessages(prev => [...prev, { 
        type: 'bot', 
        text: 'Sorry, I couldn\'t connect to the server. Please try again.' 
      }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ height: '80vh', display: 'flex', flexDirection: 'column' }}>
      <Card style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        <Card.Header>
          <h4>🤖 Course Advisor Chatbot</h4>
        </Card.Header>
        <Card.Body 
          style={{ 
            flex: 1, 
            overflowY: 'auto', 
            backgroundColor: '#f8f9fa',
            padding: '20px'
          }}
        >
          {messages.map((msg, index) => (
            <div
              key={index}
              style={{
                marginBottom: '15px',
                display: 'flex',
                justifyContent: msg.type === 'user' ? 'flex-end' : 'flex-start'
              }}
            >
              <div
                style={{
                  maxWidth: '70%',
                  padding: '12px 16px',
                  borderRadius: '18px',
                  backgroundColor: msg.type === 'user' ? '#007bff' : '#ffffff',
                  color: msg.type === 'user' ? '#ffffff' : '#000000',
                  boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
                  whiteSpace: 'pre-wrap',
                  wordWrap: 'break-word'
                }}
              >
                {msg.text}
              </div>
            </div>
          ))}
          {loading && (
            <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
              <div
                style={{
                  padding: '12px 16px',
                  borderRadius: '18px',
                  backgroundColor: '#ffffff',
                  boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                }}
              >
                <span>Thinking...</span>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </Card.Body>
        <Card.Footer>
          <Form onSubmit={handleSend}>
            <InputGroup>
              <Form.Control
                type="text"
                placeholder="Type your message here... (e.g., 'Show me all courses', 'Recommend courses for programming', 'What are the office timings?')"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={loading}
              />
              <Button 
                variant="primary" 
                type="submit" 
                disabled={loading || !input.trim()}
              >
                Send
              </Button>
            </InputGroup>
          </Form>
        </Card.Footer>
      </Card>
    </div>
  );
}

export default ChatBot;



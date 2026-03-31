import React, { useState, useRef, useEffect } from 'react';
import '../styles/ChatWithData.css';

const ChatWithData = ({
  charts = [],
  columns = [],
  data = [],
  analysis = {},
  onQueryResult = () => {},
  onGenerateChart = () => {}
}) => {
  const [conversationId] = useState(`conv-${Date.now()}`);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [initializing, setInitializing] = useState(true);
  const [error, setError] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [initialized, setInitialized] = useState(false);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  const suggestedQuestions = [
    'What are the key trends in this data?',
    'Show me the top performers',
    'Compare this month vs previous month',
    'What are the main insights?',
    'Analyze distribution by category',
    'Show me any anomalies or outliers',
  ];

  // Initialize conversation on mount
  useEffect(() => {
    initializeChat();
  }, []);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const initializeChat = async () => {
    setInitializing(true);
    setError('');
    try {
      if (!data || data.length === 0 || !columns || columns.length === 0) {
        setError('No data available. Please upload a file first.');
        setInitializing(false);
        return;
      }

      const response = await fetch(
        `${import.meta.env.VITE_API_URL || 'http://localhost:3000'}/api/dashboard/chat/init`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            conversationId,
            data: data || [],
            columns: columns || [],
            analysis: analysis || {},
            charts: charts || []
          })
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to initialize chat');
      }

      const result = await response.json();
      console.log('✅ Chat initialized:', result);
      
      setMessages([{
        id: 'initial',
        role: 'assistant',
        content: result.message,
        timestamp: new Date()
      }]);
      setInitialized(true);
    } catch (err) {
      console.error('❌ Chat init error:', err);
      setError(`Failed to initialize chat: ${err.message}`);
      setInitialized(false);
    } finally {
      setInitializing(false);
    }
  };

  const sendMessage = async (messageText) => {
    if (!messageText.trim()) return;
    
    // Auto-initialize if not done yet
    if (!initialized) {
      console.log('⚠️ Chat not initialized, initializing now...');
      await initializeChat();
      // If still not initialized after attempt, don't send
      if (!initialized) {
        setError('Chat initialization failed. Please refresh the page.');
        return;
      }
    }

    try {
      setLoading(true);
      setError('');

      // Add user message to UI immediately
      const userMsg = {
        id: `msg-${Date.now()}`,
        role: 'user',
        content: messageText,
        timestamp: new Date()
      };
      setMessages(prev => [...prev, userMsg]);
      setInput('');

      // Send to backend
      const response = await fetch(
        `${import.meta.env.VITE_API_URL || 'http://localhost:3000'}/api/dashboard/chat/message`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            conversationId,
            message: messageText
          })
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        
        // If conversation not found, try re-initializing
        if (errorData.error && errorData.error.includes('Conversation not found')) {
          console.log('🔄 Conversation lost, re-initializing...');
          setInitialized(false);
          await initializeChat();
          throw new Error('Chat was reset. Please try your message again.');
        }
        
        throw new Error(errorData.error || `HTTP ${response.status}: Failed to get response`);
      }

      const result = await response.json();

      // Add AI response
      const aiMsg = {
        id: `msg-${Date.now()}-ai`,
        role: 'assistant',
        content: result.aiResponse,
        structured: result.structured,
        timestamp: new Date(),
        source: result.source || 'ai',
        warning: result.warning
      };
      setMessages(prev => [...prev, aiMsg]);

      // Trigger any suggested charts
      if (result.structured?.suggestCharts?.length > 0) {
        onQueryResult({
          interpretation: messageText,
          suggestedCharts: result.structured.suggestCharts,
          hasData: result.structured.hasNumbers
        });
      }

    } catch (err) {
      console.error('❌ Chat error:', err);
      setError(err.message || 'Failed to send message');
      // Add error message to chat
      setMessages(prev => [...prev, {
        id: `error-${Date.now()}`,
        role: 'system',
        content: `⚠️ ${err.message}`,
        timestamp: new Date()
      }]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendMessage(input);
  };

  const selectSuggestion = (question) => {
    setInput(question);
    setShowSuggestions(false);
    inputRef.current?.focus();
  };

  return (
    <div className="chat-with-data">
      <div className="cwd-header">
        <h3>💬 Chat with Your Data</h3>
        <p className="cwd-subtitle">Ask questions about your dataset in natural language</p>
      </div>

      <div className="cwd-messages">
        {initializing && messages.length === 0 && (
          <div className="cwd-message cwd-message-system">
            <div className="cwd-message-avatar">⏳</div>
            <div className="cwd-message-content">
              <p className="cwd-message-text">Initializing chat...</p>
            </div>
          </div>
        )}
        
        {messages.map((msg) => (
          <div key={msg.id} className={`cwd-message cwd-message-${msg.role}`}>
            <div className="cwd-message-avatar">
              {msg.role === 'user' ? '👤' : msg.role === 'system' ? '⚠️' : '🤖'}
            </div>
            <div className="cwd-message-content">
              {msg.warning && (
                <div className="cwd-message-badge">
                  <span className="badge-icon">📴</span>
                  <span className="badge-text">Offline Mode - API quota exceeded</span>
                </div>
              )}
              <p className="cwd-message-text">{msg.content}</p>
              {msg.structured?.keywords?.length > 0 && (
                <div className="cwd-keywords">
                  {msg.structured.keywords.map((kw, idx) => (
                    <span key={idx} className="cwd-keyword-tag">{kw}</span>
                  ))}
                </div>
              )}
              <span className="cwd-timestamp">
                {msg.timestamp?.toLocaleTimeString([], { 
                  hour: '2-digit', 
                  minute: '2-digit' 
                })}
              </span>
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {error && (
        <div className="cwd-error">
          <span>⚠️ {error}</span>
          <button onClick={() => setError('')}>✕</button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="cwd-input-form">
        <div className="cwd-input-wrapper">
          <input
            ref={inputRef}
            type="text"
            className="cwd-input"
            placeholder="Ask me anything about your data..."
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              setShowSuggestions(true);
            }}
            onFocus={() => setShowSuggestions(true)}
            onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
            disabled={loading}
          />
          <button
            type="submit"
            className="cwd-send-btn"
            disabled={loading || !input.trim()}
          >
            {loading ? '⟳' : '⬆'}
          </button>
        </div>

        {showSuggestions && input.length < 3 && (
          <div className="cwd-suggestions">
            <p className="cwd-suggestions-title">Suggested questions:</p>
            <div className="cwd-suggestions-grid">
              {suggestedQuestions.map((q, idx) => (
                <button
                  key={idx}
                  type="button"
                  className="cwd-suggestion-btn"
                  onClick={() => selectSuggestion(q)}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}
      </form>

      <div className="cwd-footer">
        <p className="cwd-info">
          💡 Tip: Ask follow-up questions based on previous responses for deeper insights
        </p>
      </div>
    </div>
  );
};

export default ChatWithData;

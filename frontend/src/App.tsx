import React, { useState, useEffect, useRef } from 'react';
import {
  Send,
  Bot,
  User,
  Loader2,
  MessageSquare,
  History,
  Settings,
  Plus,
  Sparkles,
  ChevronDown,
  Copy,
  RefreshCw,
  MoreVertical,
  LogOut,
  ShieldCheck,
  Terminal,
  Database
} from 'lucide-react';
import './index.css';

interface Message {
  id: string;
  text: string;
  sender: 'user' | 'bot';
  timestamp: Date;
}

const App: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      text: "System initialized. Ready to assist with technical architecture, development, or analysis.",
      sender: 'bot',
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const checkHealth = async () => {
      try {
        const response = await fetch('http://localhost:5000/health');
        const data = await response.json();
        setIsConnected(data.gemini_enabled || true);
      } catch (err) {
        setIsConnected(false);
      }
    };
    checkHealth();
  }, []);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async (customMessage?: string) => {
    const textToSend = customMessage || input;
    if (!textToSend.trim()) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      text: textToSend,
      sender: 'user',
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsTyping(true);

    try {
      const response = await fetch('http://localhost:5000/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: textToSend }),
      });

      const data = await response.json();
      const botMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: data.response || "Communication error: Unable to retrieve model response.",
        sender: 'bot',
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, botMessage]);
    } catch (error) {
      setMessages((prev) => [...prev, {
        id: (Date.now() + 1).toString(),
        text: 'Network Error: Failed to establish connection with the Python backend.',
        sender: 'bot',
        timestamp: new Date(),
      }]);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="pro-dashboard">
      {/* 1. Global Navigation Sidebar */}
      <aside className="side-nav">
        <div className="brand">
          <div className="brand-icon">
            <Terminal size={18} />
          </div>
          <span className="brand-name">ChatyFY <small>v2.0</small></span>
        </div>

        <button className="new-chat-btn" onClick={() => setMessages([])}>
          <Plus size={16} />
          <span>New Session</span>
        </button>

        <div className="nav-group">
          <label>Recent Analytics</label>
          <div className="history-item">
            <MessageSquare size={14} />
            <span>Python RAG Implementation</span>
          </div>
          <div className="history-item">
            <MessageSquare size={14} />
            <span>FastAPI Route Debugging</span>
          </div>
          <div className="history-item">
            <MessageSquare size={14} />
            <span>React Three Fiber Demo</span>
          </div>
        </div>

        <div className="sidebar-bottom">
          <div className="nav-group">
            <div className="bottom-link"><Database size={16} /> <span>Vector Store</span></div>
            <div className="bottom-link"><Settings size={16} /> <span>Preferences</span></div>
            <div className="user-profile">
              <div className="avatar">JD</div>
              <div className="user-info">
                <p>Lead Developer</p>
                <span>Pro Account</span>
              </div>
              <LogOut size={14} className="logout-icon" />
            </div>
          </div>
        </div>
      </aside>

      {/* 2. Main Workstation */}
      <main className="workstation">
        <header className="workstation-header">
          <div className="model-selector">
            <Sparkles size={16} className="text-amber" />
            <div className="model-info">
              <span className="model-name">Gemini 1.5 Pro</span>
              <span className="model-status">Multimodal • 128k Context</span>
            </div>
            <ChevronDown size={14} />
          </div>

          <div className="header-actions">
            <div className={`connection-pill ${isConnected ? 'online' : 'offline'}`}>
              <ShieldCheck size={14} />
              <span>{isConnected ? 'End-to-End Encrypted' : 'System Offline'}</span>
            </div>
            <button className="icon-button"><MoreVertical size={18} /></button>
          </div>
        </header>

        {/* 3. Thread Area */}
        <div className="message-thread">
          {messages.map((msg) => (
            <div key={msg.id} className={`message-block ${msg.sender}`}>
              <div className="message-container">
                <div className="message-meta">
                  <div className="sender-identity">
                    {msg.sender === 'bot' ? <Bot size={16} /> : <User size={16} />}
                    <span>{msg.sender === 'bot' ? 'System Intelligence' : 'Authorized User'}</span>
                  </div>
                  <span className="timestamp">{msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                </div>
                <div className="message-content">
                  {msg.text}
                </div>
                {msg.sender === 'bot' && (
                  <div className="message-actions">
                    <button title="Copy to Clipboard"><Copy size={12} /></button>
                    <button title="Regenerate"><RefreshCw size={12} /></button>
                  </div>
                )}
              </div>
            </div>
          ))}
          {isTyping && (
            <div className="typing-status">
              <Loader2 size={16} className="animate-spin" />
              <span>Generating response via Neural Engine...</span>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* 4. Input Architecture */}
        <footer className="input-architecture">
          <div className="input-surface">
            <div className="tool-bar">
              <button className="tool-btn">Contextual File</button>
              <button className="tool-btn">Code Snippet</button>
              <button className="tool-btn">Search Web</button>
            </div>
            <div className="text-area-wrapper">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSend()}
                placeholder="Submit technical query or command..."
                disabled={isTyping}
              />
              <button 
                className="submit-btn" 
                onClick={() => handleSend()} 
                disabled={isTyping || !input.trim()}
              >
                {isTyping ? <Loader2 className="animate-spin" size={18} /> : <Send size={18} />}
              </button>
            </div>
            <p className="legal-disclaimer">
              Confidentiality maintained. AI outputs should be verified against technical documentation.
            </p>
          </div>
        </footer>
      </main>
    </div>
  );
};

export default App;
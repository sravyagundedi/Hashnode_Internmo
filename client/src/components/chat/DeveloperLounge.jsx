import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { useSocket } from '../../hooks/useSocket';
import api from '../../api/axios';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import {
  Send,
  Code,
  Users,
  Copy,
  Check,
  Sparkles,
  MessageSquare,
  ChevronDown,
  ChevronUp,
  Terminal,
  Circle
} from 'lucide-react';
import toast from 'react-hot-toast';

const SUPPORTED_LANGUAGES = [
  { label: 'JavaScript', value: 'javascript' },
  { label: 'TypeScript', value: 'typescript' },
  { label: 'Python', value: 'python' },
  { label: 'HTML / CSS', value: 'html' },
  { label: 'JSON', value: 'json' },
  { label: 'Bash / Shell', value: 'bash' },
  { label: 'SQL', value: 'sql' }
];

const ChatCodeSnippet = ({ code, language }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    toast.success('Snippet copied to clipboard!', { duration: 1500 });
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="chat-snippet-wrapper">
      <div className="chat-snippet-header">
        <span className="chat-snippet-lang">{language || 'code'}</span>
        <button
          onClick={handleCopy}
          className="chat-snippet-copy-btn"
          title="Copy code"
        >
          {copied ? <Check size={12} className="icon-mr text-success" /> : <Copy size={12} className="icon-mr" />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <SyntaxHighlighter
        language={language || 'javascript'}
        style={vscDarkPlus}
        customStyle={{
          margin: 0,
          borderRadius: '0 0 6px 6px',
          fontSize: '0.82rem',
          lineHeight: '1.45',
          background: '#18191f'
        }}
      >
        {code}
      </SyntaxHighlighter>
    </div>
  );
};

const DeveloperLounge = () => {
  const { user, status } = useAuth();
  const { socket, isConnected } = useSocket();

  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [showCodeInput, setShowCodeInput] = useState(false);
  const [snippetCode, setSnippetCode] = useState('');
  const [snippetLang, setSnippetLang] = useState('javascript');
  const [onlineList, setOnlineList] = useState([]);
  const [onlineCount, setOnlineCount] = useState(1);
  const [typingUsers, setTypingUsers] = useState(new Set());
  const [isLoading, setIsLoading] = useState(true);

  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // Announce user online presence
  useEffect(() => {
    if (!socket || !user?._id) return;

    socket.emit('user:online', {
      userId: user._id,
      name: user.name,
      avatarUrl: user.avatarUrl
    });
  }, [socket, user]);

  // Listen for online users updates
  useEffect(() => {
    if (!socket) return;

    const handleOnlineUsers = (data) => {
      setOnlineCount(data.count || 1);
      setOnlineList(data.users || []);
    };

    socket.on('online:users', handleOnlineUsers);
    return () => {
      socket.off('online:users', handleOnlineUsers);
    };
  }, [socket]);

  // Fetch initial chat messages
  useEffect(() => {
    const fetchMessages = async () => {
      try {
        setIsLoading(true);
        const { data } = await api.get('/chat');
        setMessages(data || []);
      } catch (err) {
        console.error('Failed to load chat messages:', err);
      } finally {
        setIsLoading(false);
        setTimeout(scrollToBottom, 100);
      }
    };
    fetchMessages();
  }, []);

  // Socket listener for new messages and typing
  useEffect(() => {
    if (!socket) return;

    const handleNewMessage = (msg) => {
      setMessages((prev) => [...prev, msg]);
      setTimeout(scrollToBottom, 50);
    };

    const handleTyping = (data) => {
      if (data && data.userId !== user?._id) {
        setTypingUsers((prev) => new Set([...prev, data.userName || 'Someone']));
      }
    };

    const handleStopTyping = (data) => {
      if (data && data.userId !== user?._id) {
        setTypingUsers((prev) => {
          const next = new Set(prev);
          next.delete(data.userName || 'Someone');
          return next;
        });
      }
    };

    socket.on('chat:message', handleNewMessage);
    socket.on('chat:typing', handleTyping);
    socket.on('chat:stop_typing', handleStopTyping);

    return () => {
      socket.off('chat:message', handleNewMessage);
      socket.off('chat:typing', handleTyping);
      socket.off('chat:stop_typing', handleStopTyping);
    };
  }, [socket, user?._id]);

  // Handle typing debounce
  const handleInputChange = (e) => {
    setInputText(e.target.value);

    if (socket && user?._id) {
      socket.emit('chat:typing', { userId: user._id, userName: user.name });

      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = setTimeout(() => {
        socket.emit('chat:stop_typing', { userId: user._id, userName: user.name });
      }, 1500);
    }
  };

  // Send message
  const handleSendMessage = async (e) => {
    e?.preventDefault();
    if (!inputText.trim() && !snippetCode.trim()) return;

    if (status !== 'authenticated') {
      toast.error('Please log in to join the conversation.');
      return;
    }

    try {
      const payload = {
        content: inputText.trim() || 'Shared a code snippet:',
        codeSnippet: snippetCode.trim()
          ? {
              code: snippetCode.trim(),
              language: snippetLang
            }
          : undefined
      };

      // Reset inputs immediately for snappy UX
      setInputText('');
      setSnippetCode('');
      setShowCodeInput(false);

      if (socket && user?._id) {
        socket.emit('chat:stop_typing', { userId: user._id, userName: user.name });
      }

      await api.post('/chat', payload);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send message.');
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <div className="lounge-container">
      {/* Lounge Header */}
      <div className="lounge-header">
        <div className="lounge-header-title">
          <Terminal size={20} className="text-primary icon-mr" />
          <div>
            <h2>Developer Lounge</h2>
            <p className="lounge-subtitle">
              Real-time engineering chat, architectural debates, and live code sharing
            </p>
          </div>
        </div>
        <div className="lounge-header-status">
          <span className="live-indicator-pill">
            <Circle size={8} className="live-dot-pulse fill-current text-success" />
            <span className="live-count-text">
              {onlineCount} {onlineCount === 1 ? 'developer' : 'developers'} online
            </span>
          </span>
        </div>
      </div>

      {/* Online Users Strip */}
      {onlineList.length > 0 && (
        <div className="lounge-online-strip">
          <span className="online-strip-label">In the room:</span>
          <div className="online-avatars-row">
            {onlineList.slice(0, 10).map((u, i) => (
              <div
                key={u.userId || i}
                className="online-user-chip"
                title={u.name}
              >
                {u.avatarUrl ? (
                  <img src={u.avatarUrl} alt={u.name} className="online-chip-avatar" />
                ) : (
                  <div className="online-chip-initial">{u.name?.charAt(0) || 'D'}</div>
                )}
                <span className="online-chip-name">{u.name?.split(' ')[0]}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Chat Messages Body */}
      <div className="lounge-messages-box">
        {isLoading ? (
          <div className="lounge-loading">
            <div className="loading-spinner"></div>
            <p>Connecting to developer lounge...</p>
          </div>
        ) : messages.length === 0 ? (
          <div className="lounge-empty">
            <Sparkles size={36} className="text-primary mb-2" />
            <h3>The floor is clear!</h3>
            <p>Say hello, ask a technical question, or share a code snippet with other developers.</p>
          </div>
        ) : (
          messages.map((msg) => {
            const isSelf = msg.sender?._id === user?._id;
            const formattedTime = new Date(msg.createdAt).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit'
            });

            return (
              <div
                key={msg._id}
                className={`chat-bubble-row ${isSelf ? 'bubble-self' : ''}`}
              >
                {!isSelf && (
                  <div className="chat-avatar-wrap">
                    {msg.sender?.avatarUrl ? (
                      <img
                        src={msg.sender.avatarUrl}
                        alt={msg.sender.name}
                        className="chat-avatar"
                      />
                    ) : (
                      <div className="chat-avatar-fallback">
                        {msg.sender?.name?.charAt(0) || 'D'}
                      </div>
                    )}
                  </div>
                )}

                <div className="chat-bubble-content">
                  <div className="chat-meta">
                    <span className="chat-author-name">{msg.sender?.name || 'Developer'}</span>
                    <span className="chat-timestamp">{formattedTime}</span>
                  </div>

                  <p className="chat-text">{msg.content}</p>

                  {msg.codeSnippet && msg.codeSnippet.code && (
                    <ChatCodeSnippet
                      code={msg.codeSnippet.code}
                      language={msg.codeSnippet.language}
                    />
                  )}
                </div>
              </div>
            );
          })
        )}

        {/* Typing indicator */}
        {typingUsers.size > 0 && (
          <div className="chat-typing-indicator">
            <span className="typing-dots">
              <span></span>
              <span></span>
              <span></span>
            </span>
            <span className="typing-label">
              {Array.from(typingUsers).join(', ')} is typing...
            </span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Code Snippet Drawer (Collapsible) */}
      {showCodeInput && (
        <div className="lounge-code-drawer">
          <div className="code-drawer-top">
            <span className="drawer-title">
              <Code size={15} className="icon-mr" />
              Attach Code Snippet
            </span>
            <select
              value={snippetLang}
              onChange={(e) => setSnippetLang(e.target.value)}
              className="code-lang-select"
            >
              {SUPPORTED_LANGUAGES.map((l) => (
                <option key={l.value} value={l.value}>
                  {l.label}
                </option>
              ))}
            </select>
          </div>
          <textarea
            value={snippetCode}
            onChange={(e) => setSnippetCode(e.target.value)}
            placeholder="// Paste or write your code here..."
            className="code-drawer-textarea"
            rows={4}
          />
        </div>
      )}

      {/* Input Form */}
      <form onSubmit={handleSendMessage} className="lounge-input-form">
        <button
          type="button"
          onClick={() => setShowCodeInput(!showCodeInput)}
          className={`btn-code-toggle ${showCodeInput ? 'active' : ''}`}
          title="Share code snippet"
        >
          <Code size={18} />
        </button>

        <input
          type="text"
          value={inputText}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          placeholder={
            status === 'authenticated'
              ? 'Message #lounge... (Press Enter to send)'
              : 'Sign in to join the conversation'
          }
          disabled={status !== 'authenticated'}
          className="lounge-text-input"
        />

        <button
          type="submit"
          disabled={status !== 'authenticated' || (!inputText.trim() && !snippetCode.trim())}
          className="btn-send-message"
          aria-label="Send message"
        >
          <Send size={16} />
        </button>
      </form>
    </div>
  );
};

export default DeveloperLounge;

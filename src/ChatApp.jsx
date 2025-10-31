import React, { useEffect, useState, useRef } from 'react';
import { io } from 'socket.io-client';

// change if your backend is hosted elsewhere
const SOCKET_SERVER_URL = 'http://localhost:5000';

const ChatApp = () => {
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);

  const [username, setUsername] = useState('');
  const [joined, setJoined] = useState(false);

  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState([]); // {user, text, time} or systemMessage
  const [users, setUsers] = useState([]);

  const messagesRef = useRef(null);

  useEffect(() => {
    const s = io(SOCKET_SERVER_URL, { transports: ['websocket', 'polling'] });
    setSocket(s);

    s.on('connect', () => setConnected(true));
    s.on('disconnect', () => setConnected(false));

    s.on('message', (msg) => {
      setMessages((prev) => [...prev, { type: 'message', ...msg }]);
    });

    s.on('systemMessage', (sys) => {
      setMessages((prev) => [...prev, { type: 'system', ...sys }]);
    });

    s.on('users', (userList) => {
      setUsers(userList);
    });

    return () => {
      s.disconnect();
    };
  }, []);

  useEffect(() => {
    // auto-scroll to bottom when messages update
    if (messagesRef.current) {
      messagesRef.current.scrollTop = messagesRef.current.scrollHeight;
    }
  }, [messages]);

  const handleJoin = (e) => {
    e.preventDefault();
    if (!username.trim()) return;
    socket.emit('join', username.trim());
    setJoined(true);
  };

  const handleSend = (e) => {
    e.preventDefault();
    if (!message.trim()) return;
    socket.emit('message', { text: message.trim() });
    setMessage('');
  };

  const formatTime = (iso) => {
    try {
      const d = new Date(iso);
      return d.toLocaleTimeString();
    } catch {
      return '';
    }
  };

  return (
    <div style={styles.page}>
      <div style={styles.container}>
        <header style={styles.header}>
          <h2>Real-time Chat</h2>
          <div>
            <span style={{ marginRight: 10 }}>
              Status: {connected ? <b style={{color:'green'}}>Online</b> : <b style={{color:'red'}}>Offline</b>}
            </span>
            <span>{joined ? `You: ${username}` : 'Not joined'}</span>
          </div>
        </header>

        <div style={styles.content}>
          {/* Left: Chat */}
          <div style={styles.chatArea}>
            {/* Join form */}
            {!joined ? (
              <form onSubmit={handleJoin} style={styles.joinForm}>
                <input
                  style={styles.input}
                  placeholder="Enter your name"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                />
                <button style={styles.button} type="submit" disabled={!connected || !username.trim()}>
                  Join Chat
                </button>
              </form>
            ) : (
              <div style={styles.joinedNote}>Joined as <b>{username}</b></div>
            )}

            {/* Message list */}
            <div style={styles.messages} ref={messagesRef}>
              {messages.map((m, idx) => (
                <div key={idx} style={m.type === 'system' ? styles.systemMessage : styles.message}>
                  {m.type === 'system' ? (
                    <>
                      <div style={styles.systemText}>{m.text}</div>
                      <div style={styles.msgTime}>{formatTime(m.time)}</div>
                    </>
                  ) : (
                    <>
                      <div style={styles.msgHeader}>
                        <strong>{m.user}</strong>
                        <span style={styles.msgTime}>{formatTime(m.time)}</span>
                      </div>
                      <div>{m.text}</div>
                    </>
                  )}
                </div>
              ))}
            </div>

            {/* Send form */}
            <form onSubmit={handleSend} style={styles.sendForm}>
              <input
                style={styles.input}
                placeholder="Type your message..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                disabled={!joined}
              />
              <button style={styles.button} type="submit" disabled={!joined || !message.trim()}>
                Send
              </button>
            </form>
          </div>

          {/* Right: User list */}
          <aside style={styles.sidebar}>
            <h3>Connected Users</h3>
            <ul style={styles.userList}>
              {users.length === 0 && <li style={{opacity:0.6}}>No users</li>}
              {users.map((u, i) => (
                <li key={i}>{u}</li>
              ))}
            </ul>
          </aside>
        </div>
      </div>
    </div>
  );
};

const styles = {
  page: {
    background: '#f4f7fb',
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  container: {
    width: '90%',
    maxWidth: '1000px',
    background: '#fff',
    borderRadius: 8,
    boxShadow: '0 6px 20px rgba(0,0,0,0.08)',
    overflow: 'hidden'
  },
  header: {
    padding: '16px 20px',
    borderBottom: '1px solid #eee',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  content: {
    display: 'flex',
    gap: 20,
    padding: 20
  },
  chatArea: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    minHeight: '400px'
  },
  joinForm: {
    display: 'flex',
    gap: 10,
    marginBottom: 12
  },
  joinedNote: {
    marginBottom: 12,
    color: '#444'
  },
  messages: {
    flex: 1,
    border: '1px solid #eee',
    padding: 12,
    borderRadius: 6,
    overflowY: 'auto',
    background: '#fafafa'
  },
  message: {
    padding: 8,
    marginBottom: 8,
    background: '#fff',
    borderRadius: 6,
    boxShadow: '0 1px 2px rgba(0,0,0,0.03)'
  },
  systemMessage: {
    padding: 8,
    marginBottom: 8,
    background: '#fffbe6',
    color: '#555',
    borderRadius: 6,
    fontStyle: 'italic'
  },
  systemText: { marginBottom: 6 },
  msgHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    marginBottom: 6
  },
  msgTime: {
    fontSize: 12,
    opacity: 0.6,
    marginLeft: 8
  },
  sendForm: {
    display: 'flex',
    gap: 10,
    marginTop: 12
  },
  input: {
    flex: 1,
    padding: 10,
    fontSize: 16,
    borderRadius: 6,
    border: '1px solid #ddd'
  },
  button: {
    padding: '10px 14px',
    background: '#007bff',
    color: '#fff',
    border: 'none',
    borderRadius: 6,
    cursor: 'pointer'
  },
  sidebar: {
    width: 220,
    borderLeft: '1px solid #eee',
    paddingLeft: 16
  },
  userList: {
    listStyle: 'none',
    padding: 0,
    marginTop: 10
  }
};

export default ChatApp;

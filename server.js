const express = require('express');
const http = require('http');
const cors = require('cors');
const { Server } = require('socket.io');

const app = express();
app.use(cors());
app.get('/', (req, res) => res.send('Socket.io Chat Server is running'));

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: '*' // for development allow all origins (restrict in production)
  }
});

// Keep a map of socket.id -> username (optional)
const users = new Map();

io.on('connection', (socket) => {
  console.log(`Client connected: ${socket.id}`);

  // Client sends 'join' with username
  socket.on('join', (username) => {
    if (!username) username = 'Anonymous';
    users.set(socket.id, username);

    // Send to the connecting client a welcome
    socket.emit('systemMessage', {
      text: `Welcome ${username}!`,
      time: new Date().toISOString()
    });

    // Broadcast to others that user joined
    socket.broadcast.emit('systemMessage', {
      text: `${username} has joined the chat.`,
      time: new Date().toISOString()
    });

    // Optionally broadcast updated user list
    io.emit('users', Array.from(users.values()));
  });

  // Handle incoming chat messages
  socket.on('message', (messagePayload) => {
    // messagePayload expected: { text: '...', time?: 'ISO string' }
    const username = users.get(socket.id) || 'Anonymous';
    const msg = {
      user: username,
      text: messagePayload.text,
      time: new Date().toISOString()
    };

    // Broadcast to everyone (including sender)
    io.emit('message', msg);
  });

  socket.on('disconnect', (reason) => {
    const username = users.get(socket.id) || 'Anonymous';
    console.log(`Client disconnected: ${socket.id} (${reason})`);

    users.delete(socket.id);

    // Broadcast leaving message
    socket.broadcast.emit('systemMessage', {
      text: `${username} has left the chat.`,
      time: new Date().toISOString()
    });

    // Update user list
    io.emit('users', Array.from(users.values()));
  });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Socket.io server listening on port ${PORT}`);
});

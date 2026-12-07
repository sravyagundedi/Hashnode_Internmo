require('dotenv').config();
const http = require('http');
const path = require('path');
const fs = require('fs');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { Server } = require('socket.io');
const { connectDB } = require('./config/db');

// Route imports
const authRoutes = require('./routes/authRoutes');
const postRoutes = require('./routes/postRoutes');
const tagRoutes = require('./routes/tagRoutes');
const userRoutes = require('./routes/userRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const uploadRoutes = require('./routes/uploadRoutes');
const chatRoutes = require('./routes/chatRoutes');
const activityRoutes = require('./routes/activityRoutes');
const {
  deleteCommentRoute,
  toggleLikeCommentRoute
} = require('./routes/commentRoutes');
const { protect } = require('./middleware/authMiddleware');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');

const app = express();
const server = http.createServer(app);

// Initialize Socket.io with CORS
const io = new Server(server, {
  cors: {
    origin: (origin, callback) => callback(null, true),
    credentials: true
  }
});

// Realtime active readers tracking: Map<postId, Set<socketId>>
const postReaders = new Map();
// Online developers tracking: Map<socketId, { userId, name, avatarUrl }>
const onlineUsers = new Map();

io.on('connection', (socket) => {
  // User personal room for real-time notifications
  socket.on('user:join', (userId) => {
    if (userId) {
      socket.join(`user:${userId}`);
    }
  });

  // Track online developers in community lounge
  socket.on('user:online', (userData) => {
    if (userData && userData.userId) {
      onlineUsers.set(socket.id, {
        userId: userData.userId,
        name: userData.name || 'Developer',
        avatarUrl: userData.avatarUrl || ''
      });
      const uniqueUsers = Array.from(
        new Map(Array.from(onlineUsers.values()).map((u) => [u.userId, u])).values()
      );
      io.emit('online:users', {
        count: uniqueUsers.length,
        users: uniqueUsers
      });
    }
  });

  // User views an article -> track active reader presence
  socket.on('post:join', (postId) => {
    if (!postId) return;
    socket.join(`post:${postId}`);
    if (!postReaders.has(postId)) {
      postReaders.set(postId, new Set());
    }
    postReaders.get(postId).add(socket.id);
    const count = postReaders.get(postId).size;
    io.to(`post:${postId}`).emit('readers:count', { postId, count });
  });

  // User leaves an article
  socket.on('post:leave', (postId) => {
    if (!postId) return;
    socket.leave(`post:${postId}`);
    if (postReaders.has(postId)) {
      postReaders.get(postId).delete(socket.id);
      const count = postReaders.get(postId).size;
      io.to(`post:${postId}`).emit('readers:count', { postId, count });
      if (count === 0) postReaders.delete(postId);
    }
  });

  // Real-time discussion typing indicator
  socket.on('typing:start', ({ postId, userName }) => {
    if (postId) {
      socket.to(`post:${postId}`).emit('typing:user', { postId, userName });
    }
  });

  socket.on('typing:stop', ({ postId }) => {
    if (postId) {
      socket.to(`post:${postId}`).emit('typing:stop', { postId });
    }
  });

  // Real-time lounge chat typing indicator
  socket.on('chat:typing', (data) => {
    socket.broadcast.emit('chat:typing', data);
  });

  socket.on('chat:stop_typing', (data) => {
    socket.broadcast.emit('chat:stop_typing', data);
  });

  // Disconnect cleanup
  socket.on('disconnect', () => {
    for (const [postId, sockets] of postReaders.entries()) {
      if (sockets.has(socket.id)) {
        sockets.delete(socket.id);
        const count = sockets.size;
        io.to(`post:${postId}`).emit('readers:count', { postId, count });
        if (count === 0) postReaders.delete(postId);
      }
    }

    if (onlineUsers.has(socket.id)) {
      onlineUsers.delete(socket.id);
      const uniqueUsers = Array.from(
        new Map(Array.from(onlineUsers.values()).map((u) => [u.userId, u])).values()
      );
      io.emit('online:users', {
        count: uniqueUsers.length,
        users: uniqueUsers
      });
    }
  });
});

// Attach io to req for real-time emissions from controllers
app.use((req, res, next) => {
  req.io = io;
  next();
});

// Security headers (configured to allow external cover/avatar images & React SPA bundle)
app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginResourcePolicy: false
  })
);

// CORS configuration (supports same-origin single-link deploy + local Vite dev)
const allowedOrigins = [
  process.env.CLIENT_URL,
  process.env.RENDER_EXTERNAL_URL,
  process.env.RAILWAY_PUBLIC_DOMAIN ? `https://${process.env.RAILWAY_PUBLIC_DOMAIN}` : null,
  'http://localhost:5174',
  'http://localhost:5173',
  'http://localhost:5000',
  'http://localhost:3000',
  'http://127.0.0.1:5174',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:5000'
].filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      if (allowedOrigins.indexOf(origin) !== -1 || process.env.NODE_ENV !== 'production') {
        return callback(null, true);
      }
      return callback(new Error('CORS not allowed for this origin: ' + origin));
    },
    credentials: true
  })
);

// Express JSON parser
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Serve uploaded static assets
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// NoSQL query sanitization middleware
const sanitizeData = (obj) => {
  if (!obj || typeof obj !== 'object') return obj;
  for (const key of Object.keys(obj)) {
    if (key.startsWith('$')) {
      delete obj[key];
    } else if (typeof obj[key] === 'object') {
      sanitizeData(obj[key]);
    }
  }
  return obj;
};

app.use((req, res, next) => {
  if (req.body) sanitizeData(req.body);
  if (req.params) sanitizeData(req.params);
  if (req.query) sanitizeData(req.query);
  next();
});

// Rate limiting for auth routes
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'test' ? 1000 : 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many requests from this IP, please try again after 15 minutes' }
});

// API Routes
app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/tags', tagRoutes);
app.use('/api/users', userRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/activity', activityRoutes);
app.post('/api/comments/:id/like', protect, toggleLikeCommentRoute);
app.delete('/api/comments/:id', protect, deleteCommentRoute);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Return JSON 404 for unknown API endpoints
app.use('/api', notFound);

// Serve built React SPA for single-link full-stack deployment
const clientDistPath = path.join(__dirname, '..', 'client', 'dist');
const clientIndexHtml = path.join(clientDistPath, 'index.html');

if (process.env.NODE_ENV !== 'test' && fs.existsSync(clientIndexHtml)) {
  app.use(express.static(clientDistPath));
  app.get('*', (req, res) => {
    res.sendFile(clientIndexHtml);
  });
} else {
  app.use(notFound);
}

// Centralized error handling
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

// Connect to DB and start listening if not in test environment
if (process.env.NODE_ENV !== 'test') {
  connectDB().then(() => {
    server.listen(PORT, () => {
      console.log(`Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
    });
  });
}

module.exports = app;

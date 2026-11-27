require('dotenv').config();
const http = require('http');
const path = require('path');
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
const { deleteCommentRoute } = require('./routes/commentRoutes');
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

io.on('connection', (socket) => {
  // User personal room for real-time notifications
  socket.on('user:join', (userId) => {
    if (userId) {
      socket.join(`user:${userId}`);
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
  });
});

// Attach io to req for real-time emissions from controllers
app.use((req, res, next) => {
  req.io = io;
  next();
});

// Security headers (configured to allow inline cross-origin images)
app.use(
  helmet({
    crossOriginResourcePolicy: false
  })
);

// CORS configuration
const allowedOrigins = [
  process.env.CLIENT_URL,
  'http://localhost:5174',
  'http://localhost:5173',
  'http://localhost:3000',
  'http://127.0.0.1:5174',
  'http://127.0.0.1:5173'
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
  max: 100,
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
app.delete('/api/comments/:id', protect, deleteCommentRoute);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Centralized error handling
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

// Connect to DB and start listening if not in test environment
if (process.env.NODE_ENV !== 'test') {
  connectDB().then(async () => {
    try {
      const Post = require('./models/Post');
      const count = await Post.countDocuments();
      if (count === 0 && process.env.NODE_ENV !== 'production') {
        const seedData = require('./seed');
        await seedData();
      }
    } catch (e) {
      console.warn('Initial data setup notice:', e.message);
    }

    server.listen(PORT, () => {
      console.log(`Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
    });
  });
}

module.exports = app;

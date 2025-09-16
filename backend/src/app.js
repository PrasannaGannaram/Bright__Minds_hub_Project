import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { sequelize } from '../config/db.js';

import authRoutes from './routes/auth.js';
import postRoutes from './routes/post.js';
import connectionRoutes from './routes/connection.js';
import eventRoutes from './routes/event.js';
import messageRoutes from './routes/message.js';
import likeRoutes from './routes/like.js';
import commentRoutes from './routes/comment.js';
import shareRoutes from './routes/share.js';
import profilePicRoutes from './routes/profilePic.js';
import userRoutes from './routes/user.js';
import aiRoutes from './routes/ai.js';
import notificationRoutes from './routes/notification.js';

dotenv.config();
const app = express();
import path from 'path';
import { fileURLToPath } from 'url';

app.use(cors());
app.use(express.json());

// Serve uploads as static files
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/connections', connectionRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/likes', likeRoutes);
app.use('/api/comments', commentRoutes);
app.use('/api/shares', shareRoutes);
app.use('/api/profile-pic', profilePicRoutes);
app.use('/api/user', userRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/notifications', notificationRoutes);

app.get('/', (req, res) => res.send('Bright Minds Hub API'));

const PORT = process.env.PORT || 5000;

import http from 'http';
import { Server as SocketIOServer } from 'socket.io';

const server = http.createServer(app);
const io = new SocketIOServer(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
});

// Make io accessible in controllers
app.set('io', io);

io.on('connection', (socket) => {
  console.log('A user connected:', socket.id);
  // Listen for user identification (client should emit 'join' with userId after connecting)
  socket.on('join', (userId) => {
    if (userId) {
      socket.join(String(userId));
      console.log(`User ${userId} joined their room. Socket: ${socket.id}`);
    } else {
      console.log('join event called without userId');
    }
  });
  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

sequelize.sync().then(() => {
  server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
});

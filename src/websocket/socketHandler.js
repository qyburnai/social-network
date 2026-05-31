const jwt = require('jsonwebtoken');
const User = require('../models/User');

const connectedUsers = new Map();

const initializeWebSocket = (io) => {
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      if (!token) {
        return next(new Error('Authentication error'));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.userId);

      if (!user || !user.isActive) {
        return next(new Error('Authentication error'));
      }

      socket.userId = decoded.userId;
      next();
    } catch (error) {
      next(new Error('Authentication error'));
    }
  });

  io.on('connection', (socket) => {
    console.log(`User connected: ${socket.userId}`);
    connectedUsers.set(socket.userId, socket.id);

    socket.on('join_conversation', (conversationId) => {
      socket.join(`conversation:${conversationId}`);
      console.log(`User ${socket.userId} joined conversation ${conversationId}`);
    });

    socket.on('leave_conversation', (conversationId) => {
      socket.leave(`conversation:${conversationId}`);
      console.log(`User ${socket.userId} left conversation ${conversationId}`);
    });

    socket.on('send_message', (data) => {
      io.to(`conversation:${data.conversationId}`).emit('new_message', data.message);
    });

    socket.on('typing_start', (data) => {
      socket.to(`conversation:${data.conversationId}`).emit('user_typing', {
        userId: socket.userId,
        conversationId: data.conversationId
      });
    });

    socket.on('typing_stop', (data) => {
      socket.to(`conversation:${data.conversationId}`).emit('user_stopped_typing', {
        userId: socket.userId,
        conversationId: data.conversationId
      });
    });

    socket.on('message_read', (data) => {
      socket.to(`conversation:${data.conversationId}`).emit('message_read_by', {
        userId: socket.userId,
        messageId: data.messageId
      });
    });

    socket.on('online_status', async () => {
      await User.findByIdAndUpdate(socket.userId, { lastSeen: Date.now() });
      io.emit('user_online', { userId: socket.userId });
    });

    socket.on('disconnect', async () => {
      console.log(`User disconnected: ${socket.userId}`);
      connectedUsers.delete(socket.userId);
      await User.findByIdAndUpdate(socket.userId, { lastSeen: Date.now() });
      io.emit('user_offline', { userId: socket.userId });
    });
  });
};

const emitNotification = (io, userId, notification) => {
  const socketId = connectedUsers.get(userId);
  if (socketId) {
    io.to(socketId).emit('new_notification', notification);
  }
};

const emitPostUpdate = (io, postId, action, data) => {
  io.emit('post_update', { postId, action, data });
};

module.exports = {
  initializeWebSocket,
  emitNotification,
  emitPostUpdate,
  getConnectedUsers: () => connectedUsers
};

const Notification = require('../models/Notification');

const createNotification = async (recipientId, senderId, type, data = {}) => {
  try {
    const notification = new Notification({
      recipient: recipientId,
      sender: senderId,
      type,
      ...data
    });

    await notification.save();
    return notification;
  } catch (error) {
    console.error('Error creating notification:', error);
    return null;
  }
};

const sendNotificationToUser = async (io, recipientId, senderId, type, data = {}) => {
  const notification = await createNotification(recipientId, senderId, type, data);
  if (notification) {
    const { emitNotification } = require('../websocket/socketHandler');
    emitNotification(io, recipientId, notification);
  }
  return notification;
};

module.exports = {
  createNotification,
  sendNotificationToUser
};

const Message = require('../models/Message');
const Conversation = require('../models/Conversation');

const getUnreadMessageCount = async (userId) => {
  try {
    const conversations = await Conversation.find({
      participants: userId
    });

    let unreadCount = 0;

    for (const conversation of conversations) {
      const count = await Message.countDocuments({
        conversation: conversation._id,
        sender: { $ne: userId },
        'readBy.user': { $ne: userId }
      });
      unreadCount += count;
    }

    return unreadCount;
  } catch (error) {
    console.error('Error getting unread message count:', error);
    return 0;
  }
};

const markConversationAsRead = async (conversationId, userId) => {
  try {
    const messages = await Message.find({
      conversation: conversationId,
      sender: { $ne: userId },
      'readBy.user': { $ne: userId }
    });

    for (const message of messages) {
      message.readBy.push({ user: userId, readAt: Date.now() });
      await message.save();
    }

    return true;
  } catch (error) {
    console.error('Error marking conversation as read:', error);
    return false;
  }
};

const deleteConversation = async (conversationId, userId) => {
  try {
    const conversation = await Conversation.findById(conversationId);
    if (!conversation) {
      return false;
    }

    if (!conversation.participants.includes(userId)) {
      return false;
    }

    conversation.archivedBy.push(userId);
    await conversation.save();

    return true;
  } catch (error) {
    console.error('Error deleting conversation:', error);
    return false;
  }
};

module.exports = {
  getUnreadMessageCount,
  markConversationAsRead,
  deleteConversation
};

const Message = require('../models/Message');
const Conversation = require('../models/Conversation');
const User = require('../models/User');

const getConversations = async (req, res) => {
  try {
    const { limit = 20, skip = 0 } = req.query;

    const conversations = await Conversation.find({
      participants: req.userId,
      'archivedBy': { $ne: req.userId }
    })
      .populate('participants', 'username firstName lastName avatar lastSeen')
      .populate('lastMessage')
      .sort({ lastMessageAt: -1 })
      .limit(parseInt(limit))
      .skip(parseInt(skip));

    res.json(conversations);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const createConversation = async (req, res) => {
  try {
    const { participants, isGroup, groupName, groupAvatar } = req.body;

    if (!participants.includes(req.userId)) {
      participants.push(req.userId);
    }

    if (!isGroup && participants.length === 2) {
      const existing = await Conversation.findOne({
        isGroup: false,
        participants: { $all: participants, $size: 2 }
      });

      if (existing) {
        return res.json(existing);
      }
    }

    const conversation = new Conversation({
      participants,
      isGroup,
      groupName,
      groupAvatar,
      admin: isGroup ? req.userId : null
    });

    await conversation.save();

    const populated = await Conversation.findById(conversation._id)
      .populate('participants', 'username firstName lastName avatar lastSeen');

    res.status(201).json({ message: 'Conversation created successfully', conversation: populated });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const sendMessage = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const { content, media, replyTo } = req.body;

    const conversation = await Conversation.findById(conversationId);
    if (!conversation) {
      return res.status(404).json({ message: 'Conversation not found' });
    }

    if (!conversation.participants.includes(req.userId)) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    const message = new Message({
      conversation: conversationId,
      sender: req.userId,
      content,
      media,
      replyTo
    });

    await message.save();

    conversation.lastMessage = message._id;
    conversation.lastMessageAt = Date.now();
    await conversation.save();

    const populated = await Message.findById(message._id)
      .populate('sender', 'username firstName lastName avatar')
      .populate('replyTo');

    res.status(201).json({ message: 'Message sent successfully', data: populated });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const getMessages = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const { limit = 50, skip = 0 } = req.query;

    const conversation = await Conversation.findById(conversationId);
    if (!conversation) {
      return res.status(404).json({ message: 'Conversation not found' });
    }

    if (!conversation.participants.includes(req.userId)) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    const messages = await Message.find({
      conversation: conversationId,
      deletedFor: { $ne: req.userId }
    })
      .populate('sender', 'username firstName lastName avatar')
      .populate('replyTo')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip(parseInt(skip));

    res.json(messages);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const deleteMessage = async (req, res) => {
  try {
    const { messageId } = req.params;
    const { deleteForEveryone } = req.body;

    const message = await Message.findById(messageId);
    if (!message) {
      return res.status(404).json({ message: 'Message not found' });
    }

    if (deleteForEveryone) {
      if (message.sender.toString() !== req.userId) {
        return res.status(403).json({ message: 'Not authorized' });
      }
      message.isDeleted = true;
      message.content = 'This message was deleted';
      message.media = [];
    } else {
      if (!message.deletedFor.includes(req.userId)) {
        message.deletedFor.push(req.userId);
      }
    }

    await message.save();

    res.json({ message: 'Message deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const markAsRead = async (req, res) => {
  try {
    const { conversationId } = req.params;

    const messages = await Message.find({
      conversation: conversationId,
      sender: { $ne: req.userId },
      'readBy.user': { $ne: req.userId }
    });

    for (const message of messages) {
      message.readBy.push({ user: req.userId, readAt: Date.now() });
      await message.save();
    }

    res.json({ message: 'Messages marked as read' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const addReaction = async (req, res) => {
  try {
    const { messageId } = req.params;
    const { emoji } = req.body;

    const message = await Message.findById(messageId);
    if (!message) {
      return res.status(404).json({ message: 'Message not found' });
    }

    const existingReaction = message.reactions.findIndex(
      r => r.user.toString() === req.userId && r.emoji === emoji
    );

    if (existingReaction > -1) {
      message.reactions.splice(existingReaction, 1);
    } else {
      message.reactions.push({ user: req.userId, emoji });
    }

    await message.save();

    res.json({ message: 'Reaction updated', reactions: message.reactions });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

module.exports = {
  getConversations,
  createConversation,
  sendMessage,
  getMessages,
  deleteMessage,
  markAsRead,
  addReaction
};

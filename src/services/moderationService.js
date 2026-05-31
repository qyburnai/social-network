const User = require('../models/User');
const Post = require('../models/Post');
const Comment = require('../models/Comment');

const moderateContent = async (content, type) => {
  const bannedWords = ['spam', 'scam', 'fake', 'illegal'];
  const lowerContent = content.toLowerCase();

  for (const word of bannedWords) {
    if (lowerContent.includes(word)) {
      return {
        approved: false,
        reason: 'Content contains prohibited words'
      };
    }
  }

  if (content.length > 10000) {
    return {
      approved: false,
      reason: 'Content exceeds maximum length'
    };
  }

  return {
    approved: true,
    reason: null
  };
};

const reportContent = async (contentId, contentType, reporterId, reason) => {
  try {
    console.log(`Content reported: ${contentType} ${contentId} by ${reporterId} - ${reason}`);
    return true;
  } catch (error) {
    console.error('Error reporting content:', error);
    return false;
  }
};

const banUser = async (userId, reason, duration) => {
  try {
    const user = await User.findById(userId);
    if (!user) {
      return false;
    }

    user.isActive = false;
    await user.save();

    console.log(`User ${userId} banned for ${duration} - ${reason}`);
    return true;
  } catch (error) {
    console.error('Error banning user:', error);
    return false;
  }
};

const deleteInappropriateContent = async (contentId, contentType) => {
  try {
    if (contentType === 'post') {
      await Post.findByIdAndDelete(contentId);
      await Comment.deleteMany({ post: contentId });
    } else if (contentType === 'comment') {
      await Comment.findByIdAndDelete(contentId);
    }

    console.log(`Deleted ${contentType} ${contentId}`);
    return true;
  } catch (error) {
    console.error('Error deleting content:', error);
    return false;
  }
};

module.exports = {
  moderateContent,
  reportContent,
  banUser,
  deleteInappropriateContent
};

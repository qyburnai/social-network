const Post = require('../models/Post');
const User = require('../models/User');

const createActivityLog = (userId, action, details) => {
  console.log(`[ACTIVITY] User ${userId} - ${action}:`, details);
};

const logUserLogin = (userId, ipAddress, userAgent) => {
  createActivityLog(userId, 'LOGIN', { ipAddress, userAgent, timestamp: new Date() });
};

const logUserLogout = (userId) => {
  createActivityLog(userId, 'LOGOUT', { timestamp: new Date() });
};

const logPostCreation = (userId, postId) => {
  createActivityLog(userId, 'POST_CREATED', { postId, timestamp: new Date() });
};

const logPostDeletion = (userId, postId) => {
  createActivityLog(userId, 'POST_DELETED', { postId, timestamp: new Date() });
};

const logFriendRequest = (senderId, recipientId) => {
  createActivityLog(senderId, 'FRIEND_REQUEST_SENT', { recipientId, timestamp: new Date() });
};

const logFriendAccept = (userId, friendId) => {
  createActivityLog(userId, 'FRIEND_REQUEST_ACCEPTED', { friendId, timestamp: new Date() });
};

const logMessageSent = (senderId, conversationId) => {
  createActivityLog(senderId, 'MESSAGE_SENT', { conversationId, timestamp: new Date() });
};

const logGroupCreation = (userId, groupId) => {
  createActivityLog(userId, 'GROUP_CREATED', { groupId, timestamp: new Date() });
};

const logGroupJoin = (userId, groupId) => {
  createActivityLog(userId, 'GROUP_JOINED', { groupId, timestamp: new Date() });
};

const getUserActivitySummary = async (userId, days = 7) => {
  try {
    const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const postsCreated = await Post.countDocuments({
      author: userId,
      createdAt: { $gte: startDate }
    });

    const user = await User.findById(userId);

    return {
      userId,
      period: `${days} days`,
      postsCreated,
      friendsCount: user.friends.length,
      followersCount: user.followers.length,
      followingCount: user.following.length
    };
  } catch (error) {
    console.error('Error getting user activity summary:', error);
    return null;
  }
};

module.exports = {
  createActivityLog,
  logUserLogin,
  logUserLogout,
  logPostCreation,
  logPostDeletion,
  logFriendRequest,
  logFriendAccept,
  logMessageSent,
  logGroupCreation,
  logGroupJoin,
  getUserActivitySummary
};

const Post = require('../models/Post');
const User = require('../models/User');
const Comment = require('../models/Comment');

const logEvent = (eventType, userId, data) => {
  console.log(`[EVENT] ${eventType} - User: ${userId}`, data);
};

const trackPageView = (userId, page, metadata = {}) => {
  logEvent('PAGE_VIEW', userId, { page, ...metadata, timestamp: new Date() });
};

const trackUserAction = (userId, action, details = {}) => {
  logEvent('USER_ACTION', userId, { action, ...details, timestamp: new Date() });
};

const trackPostEngagement = async (postId, userId, engagementType) => {
  try {
    const post = await Post.findById(postId);
    if (!post) return;

    logEvent('POST_ENGAGEMENT', userId, {
      postId,
      engagementType,
      postAuthor: post.author,
      timestamp: new Date()
    });
  } catch (error) {
    console.error('Error tracking post engagement:', error);
  }
};

const trackUserSession = (userId, sessionData) => {
  logEvent('SESSION', userId, {
    ...sessionData,
    startTime: new Date()
  });
};

const getEngagementMetrics = async (userId, days = 30) => {
  try {
    const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const userPosts = await Post.find({
      author: userId,
      createdAt: { $gte: startDate }
    });

    const totalLikes = userPosts.reduce((sum, post) => sum + post.likes.length, 0);
    const totalComments = await Comment.countDocuments({
      post: { $in: userPosts.map(p => p._id) },
      createdAt: { $gte: startDate }
    });
    const totalShares = userPosts.reduce((sum, post) => sum + post.shares.length, 0);

    return {
      userId,
      period: `${days} days`,
      postsCreated: userPosts.length,
      totalLikes,
      totalComments,
      totalShares,
      totalEngagement: totalLikes + totalComments + totalShares,
      avgEngagementPerPost: userPosts.length > 0
        ? (totalLikes + totalComments + totalShares) / userPosts.length
        : 0
    };
  } catch (error) {
    console.error('Error getting engagement metrics:', error);
    return null;
  }
};

const trackConversion = (userId, conversionType, value = 0) => {
  logEvent('CONVERSION', userId, {
    conversionType,
    value,
    timestamp: new Date()
  });
};

const trackError = (userId, errorType, errorMessage, stackTrace = null) => {
  logEvent('ERROR', userId, {
    errorType,
    errorMessage,
    stackTrace,
    timestamp: new Date()
  });
};

const getAnalyticsSummary = async (userId, days = 7) => {
  try {
    const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const posts = await Post.find({
      author: userId,
      createdAt: { $gte: startDate }
    });

    const comments = await Comment.find({
      author: userId,
      createdAt: { $gte: startDate }
    });

    const user = await User.findById(userId);

    return {
      userId,
      period: `${days} days`,
      activity: {
        postsCreated: posts.length,
        commentsCreated: comments.length,
        friendsAdded: 0
      },
      engagement: {
        likesReceived: posts.reduce((sum, p) => sum + p.likes.length, 0),
        commentsReceived: await Comment.countDocuments({
          post: { $in: posts.map(p => p._id) }
        }),
        sharesReceived: posts.reduce((sum, p) => sum + p.shares.length, 0)
      },
      reach: {
        followers: user.followers.length,
        following: user.following.length,
        friends: user.friends.length
      }
    };
  } catch (error) {
    console.error('Error getting analytics summary:', error);
    return null;
  }
};

module.exports = {
  logEvent,
  trackPageView,
  trackUserAction,
  trackPostEngagement,
  trackUserSession,
  getEngagementMetrics,
  trackConversion,
  trackError,
  getAnalyticsSummary
};

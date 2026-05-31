const User = require('../models/User');
const Post = require('../models/Post');
const Comment = require('../models/Comment');
const Group = require('../models/Group');

const getAdminDashboard = async () => {
  try {
    const totalUsers = await User.countDocuments();
    const activeUsers = await User.countDocuments({ isActive: true });
    const totalPosts = await Post.countDocuments();
    const totalComments = await Comment.countDocuments();
    const totalGroups = await Group.countDocuments();

    const recentUsers = await User.find()
      .sort({ createdAt: -1 })
      .limit(10)
      .select('username email createdAt isActive');

    const topPosters = await Post.aggregate([
      { $group: { _id: '$author', postCount: { $sum: 1 } } },
      { $sort: { postCount: -1 } },
      { $limit: 10 }
    ]);

    const engagementStats = await Post.aggregate([
      {
        $group: {
          _id: null,
          totalLikes: { $sum: { $size: '$likes' } },
          totalShares: { $sum: { $size: '$shares' } }
        }
      }
    ]);

    return {
      totalUsers,
      activeUsers,
      totalPosts,
      totalComments,
      totalGroups,
      recentUsers,
      topPosters,
      engagementStats: engagementStats[0] || { totalLikes: 0, totalShares: 0 }
    };
  } catch (error) {
    console.error('Error getting admin dashboard:', error);
    return null;
  }
};

const getUserGrowthStats = async (days = 30) => {
  try {
    const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const userGrowth = await User.aggregate([
      { $match: { createdAt: { $gte: startDate } } },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
            day: { $dayOfMonth: '$createdAt' }
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 } }
    ]);

    return userGrowth;
  } catch (error) {
    console.error('Error getting user growth stats:', error);
    return [];
  }
};

const getContentStats = async (days = 30) => {
  try {
    const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const postStats = await Post.aggregate([
      { $match: { createdAt: { $gte: startDate } } },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
            day: { $dayOfMonth: '$createdAt' }
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 } }
    ]);

    const commentStats = await Comment.aggregate([
      { $match: { createdAt: { $gte: startDate } } },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
            day: { $dayOfMonth: '$createdAt' }
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 } }
    ]);

    return { postStats, commentStats };
  } catch (error) {
    console.error('Error getting content stats:', error);
    return { postStats: [], commentStats: [] };
  }
};

const getEngagementMetrics = async () => {
  try {
    const totalPosts = await Post.countDocuments();
    const postsWithLikes = await Post.countDocuments({ 'likes.0': { $exists: true } });
    const postsWithComments = await Post.countDocuments({ 'comments.0': { $exists: true } });

    const avgLikesPerPost = await Post.aggregate([
      { $project: { likesCount: { $size: '$likes' } } },
      { $group: { _id: null, avgLikes: { $avg: '$likesCount' } } }
    ]);

    const avgCommentsPerPost = await Post.aggregate([
      { $project: { commentsCount: { $size: '$comments' } } },
      { $group: { _id: null, avgComments: { $avg: '$commentsCount' } } }
    ]);

    return {
      totalPosts,
      postsWithLikes,
      postsWithComments,
      engagementRate: totalPosts > 0 ? ((postsWithLikes + postsWithComments) / (totalPosts * 2)) * 100 : 0,
      avgLikesPerPost: avgLikesPerPost[0]?.avgLikes || 0,
      avgCommentsPerPost: avgCommentsPerPost[0]?.avgComments || 0
    };
  } catch (error) {
    console.error('Error getting engagement metrics:', error);
    return null;
  }
};

module.exports = {
  getAdminDashboard,
  getUserGrowthStats,
  getContentStats,
  getEngagementMetrics
};

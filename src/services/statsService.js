const Post = require('../models/Post');
const User = require('../models/User');
const Comment = require('../models/Comment');
const Group = require('../models/Group');

const getSystemStats = async () => {
  try {
    const [
      totalUsers,
      activeUsers,
      totalPosts,
      totalComments,
      totalGroups,
      verifiedUsers
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ isActive: true }),
      Post.countDocuments(),
      Comment.countDocuments(),
      Group.countDocuments(),
      User.countDocuments({ isVerified: true })
    ]);

    const totalLikes = await Post.aggregate([
      { $project: { likesCount: { $size: '$likes' } } },
      { $group: { _id: null, total: { $sum: '$likesCount' } } }
    ]);

    const totalShares = await Post.aggregate([
      { $project: { sharesCount: { $size: '$shares' } } },
      { $group: { _id: null, total: { $sum: '$sharesCount' } } }
    ]);

    return {
      users: {
        total: totalUsers,
        active: activeUsers,
        verified: verifiedUsers,
        inactive: totalUsers - activeUsers
      },
      content: {
        posts: totalPosts,
        comments: totalComments,
        groups: totalGroups
      },
      engagement: {
        totalLikes: totalLikes[0]?.total || 0,
        totalShares: totalShares[0]?.total || 0
      }
    };
  } catch (error) {
    console.error('Error getting system stats:', error);
    return null;
  }
};

const getDailyActiveUsers = async (days = 7) => {
  try {
    const stats = [];

    for (let i = 0; i < days; i++) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      date.setHours(0, 0, 0, 0);

      const nextDate = new Date(date);
      nextDate.setDate(nextDate.getDate() + 1);

      const count = await User.countDocuments({
        lastSeen: { $gte: date, $lt: nextDate }
      });

      stats.unshift({
        date: date.toISOString().split('T')[0],
        activeUsers: count
      });
    }

    return stats;
  } catch (error) {
    console.error('Error getting daily active users:', error);
    return [];
  }
};

const getPopularContent = async (days = 7, limit = 10) => {
  try {
    const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const popularPosts = await Post.find({
      createdAt: { $gte: startDate },
      visibility: 'public',
      isArchived: false
    })
      .populate('author', 'username firstName lastName avatar isVerified')
      .sort({ 'likes.length': -1, 'comments.length': -1 })
      .limit(limit);

    return popularPosts;
  } catch (error) {
    console.error('Error getting popular content:', error);
    return [];
  }
};

const getTopContributors = async (limit = 10) => {
  try {
    const topPosters = await Post.aggregate([
      { $group: { _id: '$author', postCount: { $sum: 1 } } },
      { $sort: { postCount: -1 } },
      { $limit: limit }
    ]);

    const userIds = topPosters.map(p => p._id);
    const users = await User.find({ _id: { $in: userIds } })
      .select('username firstName lastName avatar isVerified');

    const contributors = topPosters.map(poster => {
      const user = users.find(u => u._id.toString() === poster._id.toString());
      return {
        user,
        postCount: poster.postCount
      };
    });

    return contributors;
  } catch (error) {
    console.error('Error getting top contributors:', error);
    return [];
  }
};

const getGrowthMetrics = async (days = 30) => {
  try {
    const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const newUsers = await User.countDocuments({ createdAt: { $gte: startDate } });
    const newPosts = await Post.countDocuments({ createdAt: { $gte: startDate } });
    const newComments = await Comment.countDocuments({ createdAt: { $gte: startDate } });
    const newGroups = await Group.countDocuments({ createdAt: { $gte: startDate } });

    const previousStartDate = new Date(startDate.getTime() - days * 24 * 60 * 60 * 1000);

    const previousUsers = await User.countDocuments({
      createdAt: { $gte: previousStartDate, $lt: startDate }
    });

    const userGrowthRate = previousUsers > 0
      ? ((newUsers - previousUsers) / previousUsers) * 100
      : 0;

    return {
      period: `${days} days`,
      newUsers,
      newPosts,
      newComments,
      newGroups,
      userGrowthRate: userGrowthRate.toFixed(2)
    };
  } catch (error) {
    console.error('Error getting growth metrics:', error);
    return null;
  }
};

module.exports = {
  getSystemStats,
  getDailyActiveUsers,
  getPopularContent,
  getTopContributors,
  getGrowthMetrics
};

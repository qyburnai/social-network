const Post = require('../models/Post');
const User = require('../models/User');

const generateFeedForUser = async (userId, limit = 20, skip = 0) => {
  try {
    const user = await User.findById(userId);
    if (!user) {
      throw new Error('User not found');
    }

    const feedUserIds = [userId, ...user.friends, ...user.following];

    const posts = await Post.find({
      $or: [
        { author: { $in: feedUserIds }, visibility: 'public' },
        { author: { $in: user.friends }, visibility: 'friends' },
        { author: userId }
      ],
      isArchived: false
    })
      .populate('author', 'username firstName lastName avatar isVerified')
      .populate('tags', 'username firstName lastName avatar')
      .sort({ createdAt: -1 })
      .limit(limit)
      .skip(skip);

    return posts;
  } catch (error) {
    console.error('Error generating feed:', error);
    throw error;
  }
};

const getRecommendedPosts = async (userId, limit = 10) => {
  try {
    const user = await User.findById(userId);
    if (!user) {
      throw new Error('User not found');
    }

    const excludeUserIds = [userId, ...user.friends, ...user.following];

    const posts = await Post.find({
      author: { $nin: excludeUserIds },
      visibility: 'public',
      isArchived: false
    })
      .populate('author', 'username firstName lastName avatar isVerified')
      .sort({ 'likes.length': -1, createdAt: -1 })
      .limit(limit);

    return posts;
  } catch (error) {
    console.error('Error getting recommended posts:', error);
    throw error;
  }
};

module.exports = {
  generateFeedForUser,
  getRecommendedPosts
};

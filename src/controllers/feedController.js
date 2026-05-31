const Post = require('../models/Post');
const User = require('../models/User');
const { getCache, setCache } = require('../config/cache');

const getFeed = async (req, res) => {
  try {
    const { limit = 20, skip = 0 } = req.query;
    const cacheKey = `feed:${req.userId}:${limit}:${skip}`;

    let posts = await getCache(cacheKey);
    if (!posts) {
      const user = await User.findById(req.userId);

      const feedUserIds = [req.userId, ...user.friends, ...user.following];

      posts = await Post.find({
        $or: [
          { author: { $in: feedUserIds }, visibility: 'public' },
          { author: { $in: user.friends }, visibility: 'friends' },
          { author: req.userId }
        ],
        isArchived: false
      })
        .populate('author', 'username firstName lastName avatar isVerified')
        .populate('tags', 'username firstName lastName avatar')
        .sort({ createdAt: -1 })
        .limit(parseInt(limit))
        .skip(parseInt(skip));

      await setCache(cacheKey, posts, 180);
    }

    res.json(posts);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const getExploreFeed = async (req, res) => {
  try {
    const { limit = 20, skip = 0 } = req.query;

    const posts = await Post.find({
      visibility: 'public',
      isArchived: false
    })
      .populate('author', 'username firstName lastName avatar isVerified')
      .populate('tags', 'username firstName lastName avatar')
      .sort({ 'likes.length': -1, createdAt: -1 })
      .limit(parseInt(limit))
      .skip(parseInt(skip));

    res.json(posts);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const getTrendingPosts = async (req, res) => {
  try {
    const { limit = 10 } = req.query;
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);

    const posts = await Post.aggregate([
      {
        $match: {
          visibility: 'public',
          isArchived: false,
          createdAt: { $gte: oneDayAgo }
        }
      },
      {
        $addFields: {
          engagementScore: {
            $add: [
              { $size: '$likes' },
              { $multiply: [{ $size: '$comments' }, 2] },
              { $multiply: [{ $size: '$shares' }, 3] }
            ]
          }
        }
      },
      { $sort: { engagementScore: -1 } },
      { $limit: parseInt(limit) }
    ]);

    const populatedPosts = await Post.populate(posts, [
      { path: 'author', select: 'username firstName lastName avatar isVerified' },
      { path: 'tags', select: 'username firstName lastName avatar' }
    ]);

    res.json(populatedPosts);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

module.exports = {
  getFeed,
  getExploreFeed,
  getTrendingPosts
};

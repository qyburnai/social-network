const User = require('../models/User');
const Post = require('../models/Post');
const Group = require('../models/Group');

const searchGlobal = async (query, options = {}) => {
  try {
    const { limit = 10, skip = 0, type = 'all' } = options;

    const results = {};

    if (type === 'all' || type === 'users') {
      results.users = await User.find({
        $or: [
          { username: { $regex: query, $options: 'i' } },
          { firstName: { $regex: query, $options: 'i' } },
          { lastName: { $regex: query, $options: 'i' } },
          { bio: { $regex: query, $options: 'i' } }
        ],
        isActive: true
      })
        .select('username firstName lastName avatar bio isVerified')
        .limit(limit)
        .skip(skip);
    }

    if (type === 'all' || type === 'posts') {
      results.posts = await Post.find({
        content: { $regex: query, $options: 'i' },
        visibility: 'public',
        isArchived: false
      })
        .populate('author', 'username firstName lastName avatar isVerified')
        .sort({ createdAt: -1 })
        .limit(limit)
        .skip(skip);
    }

    if (type === 'all' || type === 'groups') {
      results.groups = await Group.find({
        $or: [
          { name: { $regex: query, $options: 'i' } },
          { description: { $regex: query, $options: 'i' } }
        ],
        privacy: { $in: ['public', 'private'] },
        isActive: true
      })
        .populate('creator', 'username firstName lastName avatar')
        .limit(limit)
        .skip(skip);
    }

    return results;
  } catch (error) {
    console.error('Error in global search:', error);
    return {};
  }
};

const searchAutocomplete = async (query, type = 'all', limit = 5) => {
  try {
    const results = {};

    if (type === 'all' || type === 'users') {
      results.users = await User.find({
        username: { $regex: `^${query}`, $options: 'i' },
        isActive: true
      })
        .select('username firstName lastName avatar')
        .limit(limit);
    }

    if (type === 'all' || type === 'hashtags') {
      const posts = await Post.find({
        content: { $regex: `#${query}`, $options: 'i' },
        visibility: 'public'
      }).limit(20);

      const hashtags = new Set();
      posts.forEach(post => {
        const matches = post.content.match(/#\w+/g) || [];
        matches.forEach(tag => {
          if (tag.toLowerCase().includes(query.toLowerCase())) {
            hashtags.add(tag.toLowerCase());
          }
        });
      });

      results.hashtags = Array.from(hashtags).slice(0, limit);
    }

    return results;
  } catch (error) {
    console.error('Error in autocomplete search:', error);
    return {};
  }
};

const searchNearby = async (userId, radius = 50) => {
  try {
    const user = await User.findById(userId);
    if (!user || !user.location) {
      return [];
    }

    const nearbyUsers = await User.find({
      _id: { $ne: userId },
      location: { $regex: user.location, $options: 'i' },
      isActive: true
    })
      .select('username firstName lastName avatar location')
      .limit(20);

    return nearbyUsers;
  } catch (error) {
    console.error('Error searching nearby users:', error);
    return [];
  }
};

module.exports = {
  searchGlobal,
  searchAutocomplete,
  searchNearby
};

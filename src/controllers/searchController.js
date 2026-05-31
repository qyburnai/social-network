const User = require('../models/User');
const Post = require('../models/Post');
const Group = require('../models/Group');

const searchAll = async (req, res) => {
  try {
    const { query, limit = 10 } = req.query;

    if (!query) {
      return res.status(400).json({ message: 'Search query required' });
    }

    const [users, posts, groups] = await Promise.all([
      User.find({
        $or: [
          { username: { $regex: query, $options: 'i' } },
          { firstName: { $regex: query, $options: 'i' } },
          { lastName: { $regex: query, $options: 'i' } }
        ],
        isActive: true
      })
        .select('username firstName lastName avatar bio isVerified')
        .limit(parseInt(limit)),

      Post.find({
        content: { $regex: query, $options: 'i' },
        visibility: 'public',
        isArchived: false
      })
        .populate('author', 'username firstName lastName avatar isVerified')
        .limit(parseInt(limit)),

      Group.find({
        $or: [
          { name: { $regex: query, $options: 'i' } },
          { description: { $regex: query, $options: 'i' } }
        ],
        privacy: { $in: ['public', 'private'] },
        isActive: true
      })
        .select('name description avatar privacy category')
        .limit(parseInt(limit))
    ]);

    res.json({ users, posts, groups });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const searchUsers = async (req, res) => {
  try {
    const { query, limit = 20, skip = 0 } = req.query;

    if (!query) {
      return res.status(400).json({ message: 'Search query required' });
    }

    const users = await User.find({
      $or: [
        { username: { $regex: query, $options: 'i' } },
        { firstName: { $regex: query, $options: 'i' } },
        { lastName: { $regex: query, $options: 'i' } }
      ],
      isActive: true
    })
      .select('username firstName lastName avatar bio isVerified')
      .limit(parseInt(limit))
      .skip(parseInt(skip));

    res.json(users);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const searchPosts = async (req, res) => {
  try {
    const { query, limit = 20, skip = 0 } = req.query;

    if (!query) {
      return res.status(400).json({ message: 'Search query required' });
    }

    const posts = await Post.find({
      content: { $regex: query, $options: 'i' },
      visibility: 'public',
      isArchived: false
    })
      .populate('author', 'username firstName lastName avatar isVerified')
      .populate('tags', 'username firstName lastName avatar')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip(parseInt(skip));

    res.json(posts);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const searchGroups = async (req, res) => {
  try {
    const { query, limit = 20, skip = 0 } = req.query;

    if (!query) {
      return res.status(400).json({ message: 'Search query required' });
    }

    const groups = await Group.find({
      $or: [
        { name: { $regex: query, $options: 'i' } },
        { description: { $regex: query, $options: 'i' } },
        { tags: { $in: [new RegExp(query, 'i')] } }
      ],
      privacy: { $in: ['public', 'private'] },
      isActive: true
    })
      .populate('creator', 'username firstName lastName avatar')
      .sort({ 'members.length': -1 })
      .limit(parseInt(limit))
      .skip(parseInt(skip));

    res.json(groups);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

module.exports = {
  searchAll,
  searchUsers,
  searchPosts,
  searchGroups
};

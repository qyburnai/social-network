const User = require('../models/User');
const Post = require('../models/Post');
const Comment = require('../models/Comment');

const searchWithFilters = async (query, filters = {}) => {
  try {
    const { type, dateFrom, dateTo, sortBy, limit = 20, skip = 0 } = filters;

    let results = {};

    if (!type || type === 'users') {
      const userQuery = {
        $or: [
          { username: { $regex: query, $options: 'i' } },
          { firstName: { $regex: query, $options: 'i' } },
          { lastName: { $regex: query, $options: 'i' } }
        ],
        isActive: true
      };

      results.users = await User.find(userQuery)
        .select('username firstName lastName avatar bio isVerified')
        .limit(parseInt(limit))
        .skip(parseInt(skip));
    }

    if (!type || type === 'posts') {
      const postQuery = {
        content: { $regex: query, $options: 'i' },
        visibility: 'public',
        isArchived: false
      };

      if (dateFrom || dateTo) {
        postQuery.createdAt = {};
        if (dateFrom) postQuery.createdAt.$gte = new Date(dateFrom);
        if (dateTo) postQuery.createdAt.$lte = new Date(dateTo);
      }

      let postQueryBuilder = Post.find(postQuery)
        .populate('author', 'username firstName lastName avatar isVerified');

      if (sortBy === 'likes') {
        postQueryBuilder = postQueryBuilder.sort({ 'likes.length': -1 });
      } else if (sortBy === 'comments') {
        postQueryBuilder = postQueryBuilder.sort({ 'comments.length': -1 });
      } else {
        postQueryBuilder = postQueryBuilder.sort({ createdAt: -1 });
      }

      results.posts = await postQueryBuilder
        .limit(parseInt(limit))
        .skip(parseInt(skip));
    }

    return results;
  } catch (error) {
    console.error('Error searching with filters:', error);
    return {};
  }
};

const advancedUserSearch = async (criteria) => {
  try {
    const { location, verified, minFriends, maxFriends, limit = 20, skip = 0 } = criteria;

    const query = { isActive: true };

    if (location) {
      query.location = { $regex: location, $options: 'i' };
    }

    if (verified !== undefined) {
      query.isVerified = verified;
    }

    if (minFriends !== undefined || maxFriends !== undefined) {
      query.$expr = {};
      if (minFriends !== undefined) {
        query.$expr.$gte = [{ $size: '$friends' }, parseInt(minFriends)];
      }
      if (maxFriends !== undefined) {
        query.$expr.$lte = [{ $size: '$friends' }, parseInt(maxFriends)];
      }
    }

    const users = await User.find(query)
      .select('username firstName lastName avatar bio location isVerified friends')
      .limit(parseInt(limit))
      .skip(parseInt(skip));

    return users;
  } catch (error) {
    console.error('Error in advanced user search:', error);
    return [];
  }
};

const searchByLocation = async (location, limit = 20) => {
  try {
    const users = await User.find({
      location: { $regex: location, $options: 'i' },
      isActive: true
    })
      .select('username firstName lastName avatar location')
      .limit(limit);

    return users;
  } catch (error) {
    console.error('Error searching by location:', error);
    return [];
  }
};

module.exports = {
  searchWithFilters,
  advancedUserSearch,
  searchByLocation
};

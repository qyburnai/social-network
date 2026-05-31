const User = require('../models/User');
const Post = require('../models/Post');
const Group = require('../models/Group');

const getRecommendedUsers = async (userId, limit = 10) => {
  try {
    const user = await User.findById(userId);
    if (!user) {
      throw new Error('User not found');
    }

    const excludeIds = [userId, ...user.friends, ...user.following];

    const mutualFriendsUsers = await User.aggregate([
      {
        $match: {
          _id: { $nin: excludeIds.map(id => id) },
          isActive: true,
          friends: { $in: user.friends }
        }
      },
      {
        $addFields: {
          mutualFriendsCount: {
            $size: {
              $setIntersection: ['$friends', user.friends]
            }
          }
        }
      },
      { $sort: { mutualFriendsCount: -1 } },
      { $limit: limit }
    ]);

    return mutualFriendsUsers;
  } catch (error) {
    console.error('Error getting recommended users:', error);
    throw error;
  }
};

const getRecommendedGroups = async (userId, limit = 10) => {
  try {
    const user = await User.findById(userId);
    if (!user) {
      throw new Error('User not found');
    }

    const groups = await Group.find({
      _id: { $nin: user.groups },
      privacy: { $in: ['public', 'private'] },
      isActive: true
    })
      .sort({ 'members.length': -1 })
      .limit(limit);

    return groups;
  } catch (error) {
    console.error('Error getting recommended groups:', error);
    throw error;
  }
};

const getSuggestedContent = async (userId) => {
  try {
    const [users, groups, posts] = await Promise.all([
      getRecommendedUsers(userId, 5),
      getRecommendedGroups(userId, 5),
      Post.find({
        visibility: 'public',
        isArchived: false
      })
        .populate('author', 'username firstName lastName avatar isVerified')
        .sort({ 'likes.length': -1 })
        .limit(5)
    ]);

    return { users, groups, posts };
  } catch (error) {
    console.error('Error getting suggested content:', error);
    throw error;
  }
};

module.exports = {
  getRecommendedUsers,
  getRecommendedGroups,
  getSuggestedContent
};

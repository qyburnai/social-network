const Post = require('../models/Post');
const User = require('../models/User');
const Group = require('../models/Group');

const getPersonalizedFeed = async (userId, limit = 20, skip = 0) => {
  try {
    const user = await User.findById(userId);
    if (!user) {
      throw new Error('User not found');
    }

    const userInterests = await analyzeUserInterests(userId);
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
      .limit(limit * 2);

    const scoredPosts = posts.map(post => {
      let score = 0;

      if (user.friends.includes(post.author._id)) score += 10;
      if (user.following.includes(post.author._id)) score += 5;

      score += post.likes.length * 0.5;
      score += post.comments.length * 1;
      score += post.shares.length * 2;

      const postAge = (Date.now() - new Date(post.createdAt)) / (1000 * 60 * 60);
      score -= postAge * 0.1;

      const postHashtags = extractHashtags(post.content);
      const interestMatch = postHashtags.filter(tag => userInterests.includes(tag)).length;
      score += interestMatch * 3;

      return { post, score };
    });

    scoredPosts.sort((a, b) => b.score - a.score);

    return scoredPosts.slice(skip, skip + limit).map(item => item.post);
  } catch (error) {
    console.error('Error getting personalized feed:', error);
    throw error;
  }
};

const analyzeUserInterests = async (userId) => {
  try {
    const userPosts = await Post.find({ author: userId }).limit(50);
    const likedPosts = await Post.find({ 'likes.user': userId }).limit(50);

    const allContent = [...userPosts, ...likedPosts].map(p => p.content).join(' ');
    const hashtags = extractHashtags(allContent);

    const hashtagCounts = {};
    hashtags.forEach(tag => {
      hashtagCounts[tag] = (hashtagCounts[tag] || 0) + 1;
    });

    const topInterests = Object.entries(hashtagCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([tag]) => tag);

    return topInterests;
  } catch (error) {
    console.error('Error analyzing user interests:', error);
    return [];
  }
};

const extractHashtags = (content) => {
  const hashtags = content.match(/#\w+/g) || [];
  return hashtags.map(tag => tag.toLowerCase());
};

const getRecommendedContent = async (userId, limit = 10) => {
  try {
    const user = await User.findById(userId);
    const userInterests = await analyzeUserInterests(userId);

    const excludeUserIds = [userId, ...user.friends, ...user.following];

    const posts = await Post.find({
      author: { $nin: excludeUserIds },
      visibility: 'public',
      isArchived: false
    })
      .populate('author', 'username firstName lastName avatar isVerified')
      .limit(100);

    const scoredPosts = posts.map(post => {
      let score = post.likes.length * 0.5 + post.comments.length * 1 + post.shares.length * 2;

      const postHashtags = extractHashtags(post.content);
      const interestMatch = postHashtags.filter(tag => userInterests.includes(tag)).length;
      score += interestMatch * 5;

      return { post, score };
    });

    scoredPosts.sort((a, b) => b.score - a.score);

    return scoredPosts.slice(0, limit).map(item => item.post);
  } catch (error) {
    console.error('Error getting recommended content:', error);
    return [];
  }
};

const getSuggestedFriends = async (userId, limit = 10) => {
  try {
    const user = await User.findById(userId);
    const excludeIds = [userId, ...user.friends, ...user.following, ...user.blockedUsers];

    const mutualFriends = await User.aggregate([
      {
        $match: {
          _id: { $nin: excludeIds },
          isActive: true,
          friends: { $in: user.friends }
        }
      },
      {
        $addFields: {
          mutualCount: {
            $size: {
              $setIntersection: ['$friends', user.friends]
            }
          }
        }
      },
      { $sort: { mutualCount: -1 } },
      { $limit: limit },
      {
        $project: {
          username: 1,
          firstName: 1,
          lastName: 1,
          avatar: 1,
          bio: 1,
          mutualCount: 1
        }
      }
    ]);

    return mutualFriends;
  } catch (error) {
    console.error('Error getting suggested friends:', error);
    return [];
  }
};

const getSuggestedGroups = async (userId, limit = 10) => {
  try {
    const user = await User.findById(userId);
    const userInterests = await analyzeUserInterests(userId);

    const groups = await Group.find({
      _id: { $nin: user.groups },
      privacy: { $in: ['public', 'private'] },
      isActive: true
    })
      .populate('creator', 'username firstName lastName avatar')
      .limit(50);

    const scoredGroups = groups.map(group => {
      let score = group.members.length * 0.1;

      const groupTags = group.tags || [];
      const interestMatch = groupTags.filter(tag =>
        userInterests.includes(tag.toLowerCase())
      ).length;
      score += interestMatch * 5;

      const friendsInGroup = group.members.filter(m =>
        user.friends.includes(m.user)
      ).length;
      score += friendsInGroup * 3;

      return { group, score };
    });

    scoredGroups.sort((a, b) => b.score - a.score);

    return scoredGroups.slice(0, limit).map(item => item.group);
  } catch (error) {
    console.error('Error getting suggested groups:', error);
    return [];
  }
};

module.exports = {
  getPersonalizedFeed,
  analyzeUserInterests,
  getRecommendedContent,
  getSuggestedFriends,
  getSuggestedGroups
};

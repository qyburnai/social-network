const Post = require('../models/Post');
const Comment = require('../models/Comment');

const getPostAnalytics = async (postId) => {
  try {
    const post = await Post.findById(postId);
    if (!post) {
      return null;
    }

    const comments = await Comment.find({ post: postId });

    const analytics = {
      postId: post._id,
      likesCount: post.likes.length,
      commentsCount: comments.length,
      sharesCount: post.shares.length,
      engagementRate: (post.likes.length + comments.length + post.shares.length) / 100,
      topCommenters: await getTopCommenters(postId, 5),
      engagementTimeline: await getEngagementTimeline(postId)
    };

    return analytics;
  } catch (error) {
    console.error('Error getting post analytics:', error);
    return null;
  }
};

const getTopCommenters = async (postId, limit = 5) => {
  try {
    const topCommenters = await Comment.aggregate([
      { $match: { post: postId } },
      { $group: { _id: '$author', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: limit }
    ]);

    return topCommenters;
  } catch (error) {
    console.error('Error getting top commenters:', error);
    return [];
  }
};

const getEngagementTimeline = async (postId) => {
  try {
    const post = await Post.findById(postId);
    if (!post) {
      return [];
    }

    const timeline = [];
    const now = new Date();
    const postDate = new Date(post.createdAt);
    const hoursDiff = Math.floor((now - postDate) / (1000 * 60 * 60));

    for (let i = 0; i <= Math.min(hoursDiff, 24); i++) {
      const hourStart = new Date(postDate.getTime() + i * 60 * 60 * 1000);
      const hourEnd = new Date(hourStart.getTime() + 60 * 60 * 1000);

      const likesInHour = post.likes.filter(like => {
        const likeDate = new Date(like.createdAt);
        return likeDate >= hourStart && likeDate < hourEnd;
      }).length;

      const commentsInHour = await Comment.countDocuments({
        post: postId,
        createdAt: { $gte: hourStart, $lt: hourEnd }
      });

      timeline.push({
        hour: i,
        likes: likesInHour,
        comments: commentsInHour
      });
    }

    return timeline;
  } catch (error) {
    console.error('Error getting engagement timeline:', error);
    return [];
  }
};

const getUserAnalytics = async (userId) => {
  try {
    const posts = await Post.find({ author: userId });
    const totalLikes = posts.reduce((sum, post) => sum + post.likes.length, 0);
    const totalComments = await Comment.countDocuments({
      post: { $in: posts.map(p => p._id) }
    });
    const totalShares = posts.reduce((sum, post) => sum + post.shares.length, 0);

    return {
      totalPosts: posts.length,
      totalLikes,
      totalComments,
      totalShares,
      averageLikesPerPost: posts.length > 0 ? totalLikes / posts.length : 0,
      averageCommentsPerPost: posts.length > 0 ? totalComments / posts.length : 0
    };
  } catch (error) {
    console.error('Error getting user analytics:', error);
    return null;
  }
};

module.exports = {
  getPostAnalytics,
  getTopCommenters,
  getEngagementTimeline,
  getUserAnalytics
};

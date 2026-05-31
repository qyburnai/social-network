const Post = require('../models/Post');
const User = require('../models/User');
const Comment = require('../models/Comment');

const cleanupInactivePosts = async (days = 365) => {
  try {
    const cutoffDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const result = await Post.deleteMany({
      createdAt: { $lt: cutoffDate },
      'likes': { $size: 0 },
      'comments': { $size: 0 },
      'shares': { $size: 0 }
    });

    console.log(`Cleaned up ${result.deletedCount} inactive posts`);
    return result.deletedCount;
  } catch (error) {
    console.error('Error cleaning up inactive posts:', error);
    return 0;
  }
};

const cleanupInactiveUsers = async (days = 730) => {
  try {
    const cutoffDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const inactiveUsers = await User.find({
      lastSeen: { $lt: cutoffDate },
      isActive: true
    });

    for (const user of inactiveUsers) {
      user.isActive = false;
      await user.save();
    }

    console.log(`Deactivated ${inactiveUsers.length} inactive users`);
    return inactiveUsers.length;
  } catch (error) {
    console.error('Error cleaning up inactive users:', error);
    return 0;
  }
};

const cleanupOrphanedComments = async () => {
  try {
    const comments = await Comment.find();
    let deletedCount = 0;

    for (const comment of comments) {
      const postExists = await Post.exists({ _id: comment.post });
      if (!postExists) {
        await Comment.findByIdAndDelete(comment._id);
        deletedCount++;
      }
    }

    console.log(`Cleaned up ${deletedCount} orphaned comments`);
    return deletedCount;
  } catch (error) {
    console.error('Error cleaning up orphaned comments:', error);
    return 0;
  }
};

const optimizeDatabase = async () => {
  try {
    console.log('Starting database optimization...');

    const postsDeleted = await cleanupInactivePosts(365);
    const usersDeactivated = await cleanupInactiveUsers(730);
    const commentsDeleted = await cleanupOrphanedComments();

    console.log('Database optimization complete');

    return {
      postsDeleted,
      usersDeactivated,
      commentsDeleted
    };
  } catch (error) {
    console.error('Error optimizing database:', error);
    return null;
  }
};

module.exports = {
  cleanupInactivePosts,
  cleanupInactiveUsers,
  cleanupOrphanedComments,
  optimizeDatabase
};

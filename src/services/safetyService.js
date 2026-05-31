const User = require('../models/User');
const Post = require('../models/Post');
const Comment = require('../models/Comment');
const Notification = require('../models/Notification');

const blockUser = async (userId, targetUserId) => {
  try {
    const user = await User.findById(userId);
    const targetUser = await User.findById(targetUserId);

    if (!targetUser) {
      return { success: false, message: 'User not found' };
    }

    if (user.blockedUsers.includes(targetUserId)) {
      return { success: false, message: 'User already blocked' };
    }

    user.blockedUsers.push(targetUserId);
    user.friends = user.friends.filter(id => id.toString() !== targetUserId);
    user.followers = user.followers.filter(id => id.toString() !== targetUserId);
    user.following = user.following.filter(id => id.toString() !== targetUserId);

    targetUser.friends = targetUser.friends.filter(id => id.toString() !== userId);
    targetUser.followers = targetUser.followers.filter(id => id.toString() !== userId);
    targetUser.following = targetUser.following.filter(id => id.toString() !== userId);

    await user.save();
    await targetUser.save();

    return { success: true, message: 'User blocked successfully' };
  } catch (error) {
    console.error('Error blocking user:', error);
    return { success: false, message: 'Error blocking user' };
  }
};

const unblockUser = async (userId, targetUserId) => {
  try {
    const user = await User.findById(userId);

    if (!user.blockedUsers.includes(targetUserId)) {
      return { success: false, message: 'User not blocked' };
    }

    user.blockedUsers = user.blockedUsers.filter(id => id.toString() !== targetUserId);
    await user.save();

    return { success: true, message: 'User unblocked successfully' };
  } catch (error) {
    console.error('Error unblocking user:', error);
    return { success: false, message: 'Error unblocking user' };
  }
};

const reportUser = async (reporterId, targetUserId, reason, details) => {
  try {
    console.log(`User ${targetUserId} reported by ${reporterId} - Reason: ${reason}`);
    console.log(`Details: ${details}`);

    return { success: true, message: 'User reported successfully' };
  } catch (error) {
    console.error('Error reporting user:', error);
    return { success: false, message: 'Error reporting user' };
  }
};

const reportPost = async (reporterId, postId, reason, details) => {
  try {
    const post = await Post.findById(postId);
    if (!post) {
      return { success: false, message: 'Post not found' };
    }

    console.log(`Post ${postId} reported by ${reporterId} - Reason: ${reason}`);
    console.log(`Details: ${details}`);

    return { success: true, message: 'Post reported successfully' };
  } catch (error) {
    console.error('Error reporting post:', error);
    return { success: false, message: 'Error reporting post' };
  }
};

const reportComment = async (reporterId, commentId, reason, details) => {
  try {
    const comment = await Comment.findById(commentId);
    if (!comment) {
      return { success: false, message: 'Comment not found' };
    }

    console.log(`Comment ${commentId} reported by ${reporterId} - Reason: ${reason}`);
    console.log(`Details: ${details}`);

    return { success: true, message: 'Comment reported successfully' };
  } catch (error) {
    console.error('Error reporting comment:', error);
    return { success: false, message: 'Error reporting comment' };
  }
};

const muteUser = async (userId, targetUserId) => {
  try {
    const user = await User.findById(userId);

    if (!user.mutedUsers) {
      user.mutedUsers = [];
    }

    if (user.mutedUsers.includes(targetUserId)) {
      return { success: false, message: 'User already muted' };
    }

    user.mutedUsers.push(targetUserId);
    await user.save();

    return { success: true, message: 'User muted successfully' };
  } catch (error) {
    console.error('Error muting user:', error);
    return { success: false, message: 'Error muting user' };
  }
};

const unmuteUser = async (userId, targetUserId) => {
  try {
    const user = await User.findById(userId);

    if (!user.mutedUsers || !user.mutedUsers.includes(targetUserId)) {
      return { success: false, message: 'User not muted' };
    }

    user.mutedUsers = user.mutedUsers.filter(id => id.toString() !== targetUserId);
    await user.save();

    return { success: true, message: 'User unmuted successfully' };
  } catch (error) {
    console.error('Error unmuting user:', error);
    return { success: false, message: 'Error unmuting user' };
  }
};

const hidePost = async (userId, postId) => {
  try {
    const user = await User.findById(userId);

    if (!user.hiddenPosts) {
      user.hiddenPosts = [];
    }

    if (user.hiddenPosts.includes(postId)) {
      return { success: false, message: 'Post already hidden' };
    }

    user.hiddenPosts.push(postId);
    await user.save();

    return { success: true, message: 'Post hidden successfully' };
  } catch (error) {
    console.error('Error hiding post:', error);
    return { success: false, message: 'Error hiding post' };
  }
};

module.exports = {
  blockUser,
  unblockUser,
  reportUser,
  reportPost,
  reportComment,
  muteUser,
  unmuteUser,
  hidePost
};

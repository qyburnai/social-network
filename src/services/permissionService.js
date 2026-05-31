const User = require('../models/User');
const Post = require('../models/Post');

const checkUserPermissions = async (userId, action, resourceId = null) => {
  try {
    const user = await User.findById(userId);
    if (!user) {
      return { allowed: false, reason: 'User not found' };
    }

    if (!user.isActive) {
      return { allowed: false, reason: 'Account is deactivated' };
    }

    switch (action) {
      case 'create_post':
        return { allowed: true };

      case 'edit_post':
        if (!resourceId) {
          return { allowed: false, reason: 'Resource ID required' };
        }
        const post = await Post.findById(resourceId);
        if (!post) {
          return { allowed: false, reason: 'Post not found' };
        }
        if (post.author.toString() !== userId) {
          return { allowed: false, reason: 'Not authorized to edit this post' };
        }
        return { allowed: true };

      case 'delete_post':
        if (!resourceId) {
          return { allowed: false, reason: 'Resource ID required' };
        }
        const postToDelete = await Post.findById(resourceId);
        if (!postToDelete) {
          return { allowed: false, reason: 'Post not found' };
        }
        if (postToDelete.author.toString() !== userId) {
          return { allowed: false, reason: 'Not authorized to delete this post' };
        }
        return { allowed: true };

      case 'send_message':
        if (user.privacy.allowMessages === 'none') {
          return { allowed: false, reason: 'User has disabled messages' };
        }
        return { allowed: true };

      case 'send_friend_request':
        if (!user.privacy.allowFriendRequests) {
          return { allowed: false, reason: 'User has disabled friend requests' };
        }
        return { allowed: true };

      default:
        return { allowed: false, reason: 'Unknown action' };
    }
  } catch (error) {
    console.error('Error checking permissions:', error);
    return { allowed: false, reason: 'Error checking permissions' };
  }
};

const canViewProfile = async (viewerId, profileUserId) => {
  try {
    const profileUser = await User.findById(profileUserId);
    if (!profileUser) {
      return { allowed: false, reason: 'User not found' };
    }

    if (profileUser._id.toString() === viewerId) {
      return { allowed: true };
    }

    if (profileUser.blockedUsers.includes(viewerId)) {
      return { allowed: false, reason: 'You are blocked by this user' };
    }

    const viewer = await User.findById(viewerId);
    if (viewer && viewer.blockedUsers.includes(profileUserId)) {
      return { allowed: false, reason: 'You have blocked this user' };
    }

    switch (profileUser.privacy.profileVisibility) {
      case 'public':
        return { allowed: true };
      case 'friends':
        if (profileUser.friends.includes(viewerId)) {
          return { allowed: true };
        }
        return { allowed: false, reason: 'Profile is private to friends only' };
      case 'private':
        return { allowed: false, reason: 'Profile is private' };
      default:
        return { allowed: true };
    }
  } catch (error) {
    console.error('Error checking profile view permission:', error);
    return { allowed: false, reason: 'Error checking permissions' };
  }
};

const canViewPost = async (viewerId, postId) => {
  try {
    const post = await Post.findById(postId).populate('author');
    if (!post) {
      return { allowed: false, reason: 'Post not found' };
    }

    if (post.author._id.toString() === viewerId) {
      return { allowed: true };
    }

    const viewer = await User.findById(viewerId);
    if (viewer && viewer.blockedUsers.includes(post.author._id)) {
      return { allowed: false, reason: 'You have blocked this user' };
    }

    if (post.author.blockedUsers && post.author.blockedUsers.includes(viewerId)) {
      return { allowed: false, reason: 'You are blocked by this user' };
    }

    switch (post.visibility) {
      case 'public':
        return { allowed: true };
      case 'friends':
        if (post.author.friends.includes(viewerId)) {
          return { allowed: true };
        }
        return { allowed: false, reason: 'Post is visible to friends only' };
      case 'private':
        return { allowed: false, reason: 'Post is private' };
      case 'custom':
        if (post.allowedUsers && post.allowedUsers.includes(viewerId)) {
          return { allowed: true };
        }
        return { allowed: false, reason: 'You do not have access to this post' };
      default:
        return { allowed: true };
    }
  } catch (error) {
    console.error('Error checking post view permission:', error);
    return { allowed: false, reason: 'Error checking permissions' };
  }
};

module.exports = {
  checkUserPermissions,
  canViewProfile,
  canViewPost
};

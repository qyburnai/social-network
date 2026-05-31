const User = require('../models/User');
const Post = require('../models/Post');
const Comment = require('../models/Comment');
const Group = require('../models/Group');

const exportUserData = async (userId) => {
  try {
    const user = await User.findById(userId)
      .populate('friends', 'username email')
      .populate('groups');

    const posts = await Post.find({ author: userId })
      .populate('comments');

    const comments = await Comment.find({ author: userId });

    const userData = {
      profile: {
        username: user.username,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        bio: user.bio,
        location: user.location,
        website: user.website,
        dateOfBirth: user.dateOfBirth,
        createdAt: user.createdAt
      },
      friends: user.friends.map(f => ({ username: f.username, email: f.email })),
      groups: user.groups.map(g => ({ name: g.name, role: 'member' })),
      posts: posts.map(p => ({
        content: p.content,
        createdAt: p.createdAt,
        likesCount: p.likes.length,
        commentsCount: p.comments.length
      })),
      comments: comments.map(c => ({
        content: c.content,
        createdAt: c.createdAt
      })),
      statistics: {
        totalPosts: posts.length,
        totalComments: comments.length,
        totalFriends: user.friends.length,
        totalGroups: user.groups.length
      }
    };

    return userData;
  } catch (error) {
    console.error('Error exporting user data:', error);
    return null;
  }
};

const deleteUserAccount = async (userId) => {
  try {
    await Post.deleteMany({ author: userId });
    await Comment.deleteMany({ author: userId });

    await User.updateMany(
      { friends: userId },
      { $pull: { friends: userId } }
    );

    await User.updateMany(
      { followers: userId },
      { $pull: { followers: userId } }
    );

    await User.updateMany(
      { following: userId },
      { $pull: { following: userId } }
    );

    await Group.updateMany(
      { 'members.user': userId },
      { $pull: { members: { user: userId } } }
    );

    await User.findByIdAndDelete(userId);

    return true;
  } catch (error) {
    console.error('Error deleting user account:', error);
    return false;
  }
};

const anonymizeUserData = async (userId) => {
  try {
    const user = await User.findById(userId);
    if (!user) {
      return false;
    }

    user.username = `deleted_user_${userId.toString().slice(-8)}`;
    user.email = `deleted_${userId.toString().slice(-8)}@deleted.com`;
    user.firstName = 'Deleted';
    user.lastName = 'User';
    user.bio = '';
    user.avatar = '';
    user.coverPhoto = '';
    user.location = '';
    user.website = '';
    user.isActive = false;

    await user.save();

    return true;
  } catch (error) {
    console.error('Error anonymizing user data:', error);
    return false;
  }
};

module.exports = {
  exportUserData,
  deleteUserAccount,
  anonymizeUserData
};

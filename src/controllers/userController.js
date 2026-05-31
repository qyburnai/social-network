const User = require('../models/User');
const { getCache, setCache, deleteCache } = require('../config/cache');

const getProfile = async (req, res) => {
  try {
    const { userId } = req.params;
    const cacheKey = `user:${userId}`;

    let user = await getCache(cacheKey);
    if (!user) {
      user = await User.findById(userId)
        .populate('friends', 'username firstName lastName avatar')
        .populate('followers', 'username firstName lastName avatar')
        .populate('following', 'username firstName lastName avatar');

      if (!user) {
        return res.status(404).json({ message: 'User not found' });
      }

      await setCache(cacheKey, user, 600);
    }

    res.json(user);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const updateProfile = async (req, res) => {
  try {
    const { firstName, lastName, bio, location, website, dateOfBirth } = req.body;

    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (firstName) user.firstName = firstName;
    if (lastName) user.lastName = lastName;
    if (bio !== undefined) user.bio = bio;
    if (location !== undefined) user.location = location;
    if (website !== undefined) user.website = website;
    if (dateOfBirth) user.dateOfBirth = dateOfBirth;

    await user.save();
    await deleteCache(`user:${user._id}`);

    res.json({ message: 'Profile updated successfully', user });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const updateAvatar = async (req, res) => {
  try {
    const { avatar } = req.body;

    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    user.avatar = avatar;
    await user.save();
    await deleteCache(`user:${user._id}`);

    res.json({ message: 'Avatar updated successfully', user });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const updateCoverPhoto = async (req, res) => {
  try {
    const { coverPhoto } = req.body;

    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    user.coverPhoto = coverPhoto;
    await user.save();
    await deleteCache(`user:${user._id}`);

    res.json({ message: 'Cover photo updated successfully', user });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const updatePrivacySettings = async (req, res) => {
  try {
    const { privacy } = req.body;

    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    user.privacy = { ...user.privacy, ...privacy };
    await user.save();
    await deleteCache(`user:${user._id}`);

    res.json({ message: 'Privacy settings updated successfully', user });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const updateNotificationSettings = async (req, res) => {
  try {
    const { notifications } = req.body;

    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    user.notifications = { ...user.notifications, ...notifications };
    await user.save();
    await deleteCache(`user:${user._id}`);

    res.json({ message: 'Notification settings updated successfully', user });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const searchUsers = async (req, res) => {
  try {
    const { query, limit = 20, skip = 0 } = req.query;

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

const blockUser = async (req, res) => {
  try {
    const { userId } = req.params;

    const user = await User.findById(req.userId);
    const targetUser = await User.findById(userId);

    if (!targetUser) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (user.blockedUsers.includes(userId)) {
      return res.status(400).json({ message: 'User already blocked' });
    }

    user.blockedUsers.push(userId);
    user.friends = user.friends.filter(id => id.toString() !== userId);
    user.followers = user.followers.filter(id => id.toString() !== userId);
    user.following = user.following.filter(id => id.toString() !== userId);

    targetUser.friends = targetUser.friends.filter(id => id.toString() !== req.userId);
    targetUser.followers = targetUser.followers.filter(id => id.toString() !== req.userId);
    targetUser.following = targetUser.following.filter(id => id.toString() !== req.userId);

    await user.save();
    await targetUser.save();

    await deleteCache(`user:${user._id}`);
    await deleteCache(`user:${targetUser._id}`);

    res.json({ message: 'User blocked successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const unblockUser = async (req, res) => {
  try {
    const { userId } = req.params;

    const user = await User.findById(req.userId);

    if (!user.blockedUsers.includes(userId)) {
      return res.status(400).json({ message: 'User not blocked' });
    }

    user.blockedUsers = user.blockedUsers.filter(id => id.toString() !== userId);
    await user.save();
    await deleteCache(`user:${user._id}`);

    res.json({ message: 'User unblocked successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const deactivateAccount = async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    user.isActive = false;
    await user.save();
    await deleteCache(`user:${user._id}`);

    res.json({ message: 'Account deactivated successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

module.exports = {
  getProfile,
  updateProfile,
  updateAvatar,
  updateCoverPhoto,
  updatePrivacySettings,
  updateNotificationSettings,
  searchUsers,
  blockUser,
  unblockUser,
  deactivateAccount
};

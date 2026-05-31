const User = require('../models/User');
const Notification = require('../models/Notification');
const { deleteCache } = require('../config/cache');

const sendFriendRequest = async (req, res) => {
  try {
    const { userId } = req.params;

    if (userId === req.userId) {
      return res.status(400).json({ message: 'Cannot send friend request to yourself' });
    }

    const user = await User.findById(req.userId);
    const targetUser = await User.findById(userId);

    if (!targetUser) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (user.friends.includes(userId)) {
      return res.status(400).json({ message: 'Already friends' });
    }

    const existingRequest = targetUser.friendRequests.find(
      req => req.from.toString() === user._id.toString()
    );

    if (existingRequest) {
      return res.status(400).json({ message: 'Friend request already sent' });
    }

    targetUser.friendRequests.push({ from: req.userId });
    await targetUser.save();

    const notification = new Notification({
      recipient: userId,
      sender: req.userId,
      type: 'friend_request'
    });
    await notification.save();

    await deleteCache(`user:${userId}`);

    res.json({ message: 'Friend request sent successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const acceptFriendRequest = async (req, res) => {
  try {
    const { userId } = req.params;

    const user = await User.findById(req.userId);
    const requestUser = await User.findById(userId);

    if (!requestUser) {
      return res.status(404).json({ message: 'User not found' });
    }

    const requestIndex = user.friendRequests.findIndex(
      req => req.from.toString() === userId
    );

    if (requestIndex === -1) {
      return res.status(400).json({ message: 'No friend request from this user' });
    }

    user.friendRequests.splice(requestIndex, 1);
    user.friends.push(userId);
    requestUser.friends.push(req.userId);

    await user.save();
    await requestUser.save();

    const notification = new Notification({
      recipient: userId,
      sender: req.userId,
      type: 'friend_accept'
    });
    await notification.save();

    await deleteCache(`user:${req.userId}`);
    await deleteCache(`user:${userId}`);

    res.json({ message: 'Friend request accepted' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const rejectFriendRequest = async (req, res) => {
  try {
    const { userId } = req.params;

    const user = await User.findById(req.userId);

    const requestIndex = user.friendRequests.findIndex(
      req => req.from.toString() === userId
    );

    if (requestIndex === -1) {
      return res.status(400).json({ message: 'No friend request from this user' });
    }

    user.friendRequests.splice(requestIndex, 1);
    await user.save();

    await deleteCache(`user:${req.userId}`);

    res.json({ message: 'Friend request rejected' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const removeFriend = async (req, res) => {
  try {
    const { userId } = req.params;

    const user = await User.findById(req.userId);
    const friendUser = await User.findById(userId);

    if (!friendUser) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (!user.friends.includes(userId)) {
      return res.status(400).json({ message: 'Not friends with this user' });
    }

    user.friends = user.friends.filter(id => id.toString() !== userId);
    friendUser.friends = friendUser.friends.filter(id => id.toString() !== req.userId);

    await user.save();
    await friendUser.save();

    await deleteCache(`user:${req.userId}`);
    await deleteCache(`user:${userId}`);

    res.json({ message: 'Friend removed successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const getFriends = async (req, res) => {
  try {
    const { userId } = req.params;
    const { limit = 20, skip = 0 } = req.query;

    const user = await User.findById(userId)
      .populate({
        path: 'friends',
        select: 'username firstName lastName avatar bio isVerified',
        options: {
          limit: parseInt(limit),
          skip: parseInt(skip)
        }
      });

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json(user.friends);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const getFriendRequests = async (req, res) => {
  try {
    const user = await User.findById(req.userId)
      .populate({
        path: 'friendRequests.from',
        select: 'username firstName lastName avatar bio isVerified'
      });

    res.json(user.friendRequests);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const followUser = async (req, res) => {
  try {
    const { userId } = req.params;

    if (userId === req.userId) {
      return res.status(400).json({ message: 'Cannot follow yourself' });
    }

    const user = await User.findById(req.userId);
    const targetUser = await User.findById(userId);

    if (!targetUser) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (user.following.includes(userId)) {
      return res.status(400).json({ message: 'Already following this user' });
    }

    user.following.push(userId);
    targetUser.followers.push(req.userId);

    await user.save();
    await targetUser.save();

    const notification = new Notification({
      recipient: userId,
      sender: req.userId,
      type: 'follow'
    });
    await notification.save();

    await deleteCache(`user:${req.userId}`);
    await deleteCache(`user:${userId}`);

    res.json({ message: 'User followed successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const unfollowUser = async (req, res) => {
  try {
    const { userId } = req.params;

    const user = await User.findById(req.userId);
    const targetUser = await User.findById(userId);

    if (!targetUser) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (!user.following.includes(userId)) {
      return res.status(400).json({ message: 'Not following this user' });
    }

    user.following = user.following.filter(id => id.toString() !== userId);
    targetUser.followers = targetUser.followers.filter(id => id.toString() !== req.userId);

    await user.save();
    await targetUser.save();

    await deleteCache(`user:${req.userId}`);
    await deleteCache(`user:${userId}`);

    res.json({ message: 'User unfollowed successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

module.exports = {
  sendFriendRequest,
  acceptFriendRequest,
  rejectFriendRequest,
  removeFriend,
  getFriends,
  getFriendRequests,
  followUser,
  unfollowUser
};

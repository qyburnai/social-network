const Group = require('../models/Group');
const User = require('../models/User');
const Notification = require('../models/Notification');

const createGroup = async (req, res) => {
  try {
    const { name, description, avatar, coverPhoto, privacy, category, rules, tags } = req.body;

    const group = new Group({
      name,
      description,
      avatar,
      coverPhoto,
      creator: req.userId,
      admins: [req.userId],
      members: [{ user: req.userId, role: 'admin' }],
      privacy,
      category,
      rules,
      tags
    });

    await group.save();

    await User.findByIdAndUpdate(req.userId, {
      $push: { groups: group._id }
    });

    res.status(201).json({ message: 'Group created successfully', group });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const getGroup = async (req, res) => {
  try {
    const { groupId } = req.params;

    const group = await Group.findById(groupId)
      .populate('creator', 'username firstName lastName avatar')
      .populate('admins', 'username firstName lastName avatar')
      .populate('moderators', 'username firstName lastName avatar')
      .populate('members.user', 'username firstName lastName avatar');

    if (!group) {
      return res.status(404).json({ message: 'Group not found' });
    }

    res.json(group);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const updateGroup = async (req, res) => {
  try {
    const { groupId } = req.params;
    const { name, description, avatar, coverPhoto, privacy, category, rules, tags } = req.body;

    const group = await Group.findById(groupId);
    if (!group) {
      return res.status(404).json({ message: 'Group not found' });
    }

    if (!group.admins.includes(req.userId)) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    if (name) group.name = name;
    if (description !== undefined) group.description = description;
    if (avatar) group.avatar = avatar;
    if (coverPhoto) group.coverPhoto = coverPhoto;
    if (privacy) group.privacy = privacy;
    if (category) group.category = category;
    if (rules) group.rules = rules;
    if (tags) group.tags = tags;

    await group.save();

    res.json({ message: 'Group updated successfully', group });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const joinGroup = async (req, res) => {
  try {
    const { groupId } = req.params;

    const group = await Group.findById(groupId);
    if (!group) {
      return res.status(404).json({ message: 'Group not found' });
    }

    const isMember = group.members.some(m => m.user.toString() === req.userId);
    if (isMember) {
      return res.status(400).json({ message: 'Already a member' });
    }

    if (group.privacy === 'private' || group.privacy === 'secret') {
      const isPending = group.pendingMembers.some(m => m.user.toString() === req.userId);
      if (isPending) {
        return res.status(400).json({ message: 'Request already pending' });
      }

      group.pendingMembers.push({ user: req.userId });
      await group.save();

      return res.json({ message: 'Join request sent' });
    }

    group.members.push({ user: req.userId, role: 'member' });
    await group.save();

    await User.findByIdAndUpdate(req.userId, {
      $push: { groups: groupId }
    });

    res.json({ message: 'Joined group successfully', group });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const leaveGroup = async (req, res) => {
  try {
    const { groupId } = req.params;

    const group = await Group.findById(groupId);
    if (!group) {
      return res.status(404).json({ message: 'Group not found' });
    }

    if (group.creator.toString() === req.userId) {
      return res.status(400).json({ message: 'Creator cannot leave group. Transfer ownership first.' });
    }

    group.members = group.members.filter(m => m.user.toString() !== req.userId);
    group.admins = group.admins.filter(id => id.toString() !== req.userId);
    group.moderators = group.moderators.filter(id => id.toString() !== req.userId);

    await group.save();

    await User.findByIdAndUpdate(req.userId, {
      $pull: { groups: groupId }
    });

    res.json({ message: 'Left group successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const approveMember = async (req, res) => {
  try {
    const { groupId, userId } = req.params;

    const group = await Group.findById(groupId);
    if (!group) {
      return res.status(404).json({ message: 'Group not found' });
    }

    if (!group.admins.includes(req.userId) && !group.moderators.includes(req.userId)) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    const pendingIndex = group.pendingMembers.findIndex(m => m.user.toString() === userId);
    if (pendingIndex === -1) {
      return res.status(400).json({ message: 'No pending request from this user' });
    }

    group.pendingMembers.splice(pendingIndex, 1);
    group.members.push({ user: userId, role: 'member' });

    await group.save();

    await User.findByIdAndUpdate(userId, {
      $push: { groups: groupId }
    });

    const notification = new Notification({
      recipient: userId,
      sender: req.userId,
      type: 'group_join',
      group: groupId
    });
    await notification.save();

    res.json({ message: 'Member approved successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const removeMember = async (req, res) => {
  try {
    const { groupId, userId } = req.params;

    const group = await Group.findById(groupId);
    if (!group) {
      return res.status(404).json({ message: 'Group not found' });
    }

    if (!group.admins.includes(req.userId)) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    if (group.creator.toString() === userId) {
      return res.status(400).json({ message: 'Cannot remove group creator' });
    }

    group.members = group.members.filter(m => m.user.toString() !== userId);
    group.admins = group.admins.filter(id => id.toString() !== userId);
    group.moderators = group.moderators.filter(id => id.toString() !== userId);

    await group.save();

    await User.findByIdAndUpdate(userId, {
      $pull: { groups: groupId }
    });

    res.json({ message: 'Member removed successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const updateMemberRole = async (req, res) => {
  try {
    const { groupId, userId } = req.params;
    const { role } = req.body;

    const group = await Group.findById(groupId);
    if (!group) {
      return res.status(404).json({ message: 'Group not found' });
    }

    if (!group.admins.includes(req.userId)) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    const member = group.members.find(m => m.user.toString() === userId);
    if (!member) {
      return res.status(404).json({ message: 'Member not found' });
    }

    member.role = role;

    if (role === 'admin' && !group.admins.includes(userId)) {
      group.admins.push(userId);
      group.moderators = group.moderators.filter(id => id.toString() !== userId);
    } else if (role === 'moderator' && !group.moderators.includes(userId)) {
      group.moderators.push(userId);
      group.admins = group.admins.filter(id => id.toString() !== userId);
    } else if (role === 'member') {
      group.admins = group.admins.filter(id => id.toString() !== userId);
      group.moderators = group.moderators.filter(id => id.toString() !== userId);
    }

    await group.save();

    res.json({ message: 'Member role updated successfully', group });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

module.exports = {
  createGroup,
  getGroup,
  updateGroup,
  joinGroup,
  leaveGroup,
  approveMember,
  removeMember,
  updateMemberRole
};

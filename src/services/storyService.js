const Post = require('../models/Post');
const User = require('../models/User');

const createStory = async (userId, content, media, duration = 24) => {
  try {
    const expiresAt = new Date(Date.now() + duration * 60 * 60 * 1000);

    const story = new Post({
      author: userId,
      content,
      media,
      visibility: 'public',
      isStory: true,
      expiresAt
    });

    await story.save();

    console.log(`Story created by user ${userId}, expires at ${expiresAt}`);
    return story;
  } catch (error) {
    console.error('Error creating story:', error);
    return null;
  }
};

const getActiveStories = async (userId) => {
  try {
    const user = await User.findById(userId);
    const followingIds = [...user.friends, ...user.following, userId];

    const stories = await Post.find({
      author: { $in: followingIds },
      isStory: true,
      expiresAt: { $gt: new Date() }
    })
      .populate('author', 'username firstName lastName avatar isVerified')
      .sort({ createdAt: -1 });

    const groupedStories = {};
    stories.forEach(story => {
      const authorId = story.author._id.toString();
      if (!groupedStories[authorId]) {
        groupedStories[authorId] = {
          author: story.author,
          stories: []
        };
      }
      groupedStories[authorId].stories.push(story);
    });

    return Object.values(groupedStories);
  } catch (error) {
    console.error('Error getting active stories:', error);
    return [];
  }
};

const viewStory = async (storyId, viewerId) => {
  try {
    const story = await Post.findById(storyId);
    if (!story || !story.isStory) {
      return false;
    }

    if (!story.views) {
      story.views = [];
    }

    const alreadyViewed = story.views.some(v => v.user.toString() === viewerId);
    if (!alreadyViewed) {
      story.views.push({ user: viewerId, viewedAt: Date.now() });
      await story.save();
    }

    return true;
  } catch (error) {
    console.error('Error viewing story:', error);
    return false;
  }
};

const deleteExpiredStories = async () => {
  try {
    const result = await Post.deleteMany({
      isStory: true,
      expiresAt: { $lt: new Date() }
    });

    console.log(`Deleted ${result.deletedCount} expired stories`);
    return result.deletedCount;
  } catch (error) {
    console.error('Error deleting expired stories:', error);
    return 0;
  }
};

const getStoryViewers = async (storyId) => {
  try {
    const story = await Post.findById(storyId)
      .populate('views.user', 'username firstName lastName avatar');

    if (!story || !story.isStory) {
      return [];
    }

    return story.views;
  } catch (error) {
    console.error('Error getting story viewers:', error);
    return [];
  }
};

module.exports = {
  createStory,
  getActiveStories,
  viewStory,
  deleteExpiredStories,
  getStoryViewers
};

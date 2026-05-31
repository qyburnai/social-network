const Post = require('../models/Post');
const User = require('../models/User');
const Comment = require('../models/Comment');

const createBackup = async () => {
  try {
    const timestamp = new Date().toISOString();
    console.log(`Creating backup at ${timestamp}`);

    const users = await User.find().lean();
    const posts = await Post.find().lean();
    const comments = await Comment.find().lean();

    const backup = {
      timestamp,
      users: users.length,
      posts: posts.length,
      comments: comments.length,
      data: { users, posts, comments }
    };

    console.log(`Backup created: ${users.length} users, ${posts.length} posts, ${comments.length} comments`);

    return backup;
  } catch (error) {
    console.error('Error creating backup:', error);
    return null;
  }
};

const restoreBackup = async (backupData) => {
  try {
    console.log('Starting restore from backup...');

    if (backupData.data.users) {
      await User.insertMany(backupData.data.users);
      console.log(`Restored ${backupData.data.users.length} users`);
    }

    if (backupData.data.posts) {
      await Post.insertMany(backupData.data.posts);
      console.log(`Restored ${backupData.data.posts.length} posts`);
    }

    if (backupData.data.comments) {
      await Comment.insertMany(backupData.data.comments);
      console.log(`Restored ${backupData.data.comments.length} comments`);
    }

    console.log('Restore completed successfully');
    return true;
  } catch (error) {
    console.error('Error restoring backup:', error);
    return false;
  }
};

const exportData = async (type, filters = {}) => {
  try {
    let data;

    switch (type) {
      case 'users':
        data = await User.find(filters).lean();
        break;
      case 'posts':
        data = await Post.find(filters).lean();
        break;
      case 'comments':
        data = await Comment.find(filters).lean();
        break;
      default:
        throw new Error('Invalid export type');
    }

    return {
      type,
      count: data.length,
      exportedAt: new Date().toISOString(),
      data
    };
  } catch (error) {
    console.error('Error exporting data:', error);
    return null;
  }
};

const importData = async (type, data) => {
  try {
    let result;

    switch (type) {
      case 'users':
        result = await User.insertMany(data);
        break;
      case 'posts':
        result = await Post.insertMany(data);
        break;
      case 'comments':
        result = await Comment.insertMany(data);
        break;
      default:
        throw new Error('Invalid import type');
    }

    console.log(`Imported ${result.length} ${type}`);
    return result;
  } catch (error) {
    console.error('Error importing data:', error);
    return null;
  }
};

module.exports = {
  createBackup,
  restoreBackup,
  exportData,
  importData
};

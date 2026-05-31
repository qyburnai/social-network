const User = require('../models/User');
const Post = require('../models/Post');

const createPoll = async (userId, question, options, duration = 24) => {
  try {
    const expiresAt = new Date(Date.now() + duration * 60 * 60 * 1000);

    const pollData = {
      question,
      options: options.map(opt => ({
        text: opt,
        votes: []
      })),
      expiresAt
    };

    const post = new Post({
      author: userId,
      content: question,
      visibility: 'public',
      isPoll: true,
      pollData
    });

    await post.save();

    return post;
  } catch (error) {
    console.error('Error creating poll:', error);
    return null;
  }
};

const votePoll = async (postId, userId, optionIndex) => {
  try {
    const post = await Post.findById(postId);
    if (!post || !post.isPoll) {
      return { success: false, message: 'Poll not found' };
    }

    if (new Date() > new Date(post.pollData.expiresAt)) {
      return { success: false, message: 'Poll has expired' };
    }

    const hasVoted = post.pollData.options.some(opt =>
      opt.votes.some(v => v.user.toString() === userId)
    );

    if (hasVoted) {
      post.pollData.options.forEach(opt => {
        opt.votes = opt.votes.filter(v => v.user.toString() !== userId);
      });
    }

    if (optionIndex >= 0 && optionIndex < post.pollData.options.length) {
      post.pollData.options[optionIndex].votes.push({
        user: userId,
        votedAt: Date.now()
      });
    }

    await post.save();

    return { success: true, message: 'Vote recorded', poll: post };
  } catch (error) {
    console.error('Error voting on poll:', error);
    return { success: false, message: 'Error voting on poll' };
  }
};

const getPollResults = async (postId) => {
  try {
    const post = await Post.findById(postId);
    if (!post || !post.isPoll) {
      return null;
    }

    const totalVotes = post.pollData.options.reduce(
      (sum, opt) => sum + opt.votes.length,
      0
    );

    const results = post.pollData.options.map(opt => ({
      text: opt.text,
      votes: opt.votes.length,
      percentage: totalVotes > 0 ? (opt.votes.length / totalVotes) * 100 : 0
    }));

    return {
      question: post.pollData.question,
      totalVotes,
      options: results,
      expiresAt: post.pollData.expiresAt,
      isExpired: new Date() > new Date(post.pollData.expiresAt)
    };
  } catch (error) {
    console.error('Error getting poll results:', error);
    return null;
  }
};

module.exports = {
  createPoll,
  votePoll,
  getPollResults
};

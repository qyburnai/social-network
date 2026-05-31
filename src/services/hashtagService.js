const Post = require('../models/Post');
const User = require('../models/User');

const getTrendingHashtags = async (limit = 10) => {
  try {
    const posts = await Post.find({
      visibility: 'public',
      isArchived: false,
      createdAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) }
    });

    const hashtagCounts = {};

    posts.forEach(post => {
      const hashtags = post.content.match(/#\w+/g) || [];
      hashtags.forEach(tag => {
        const normalizedTag = tag.toLowerCase();
        hashtagCounts[normalizedTag] = (hashtagCounts[normalizedTag] || 0) + 1;
      });
    });

    const sortedHashtags = Object.entries(hashtagCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
      .map(([tag, count]) => ({ tag, count }));

    return sortedHashtags;
  } catch (error) {
    console.error('Error getting trending hashtags:', error);
    return [];
  }
};

const getPostsByHashtag = async (hashtag, limit = 20, skip = 0) => {
  try {
    const normalizedTag = hashtag.startsWith('#') ? hashtag : `#${hashtag}`;

    const posts = await Post.find({
      content: { $regex: normalizedTag, $options: 'i' },
      visibility: 'public',
      isArchived: false
    })
      .populate('author', 'username firstName lastName avatar isVerified')
      .sort({ createdAt: -1 })
      .limit(limit)
      .skip(skip);

    return posts;
  } catch (error) {
    console.error('Error getting posts by hashtag:', error);
    return [];
  }
};

const extractHashtags = (content) => {
  const hashtags = content.match(/#\w+/g) || [];
  return hashtags.map(tag => tag.toLowerCase());
};

const extractMentions = (content) => {
  const mentions = content.match(/@\w+/g) || [];
  return mentions.map(mention => mention.slice(1));
};

const processMentions = async (content, postId) => {
  try {
    const mentions = extractMentions(content);

    for (const username of mentions) {
      const user = await User.findOne({ username });
      if (user) {
        console.log(`User ${username} mentioned in post ${postId}`);
      }
    }

    return mentions;
  } catch (error) {
    console.error('Error processing mentions:', error);
    return [];
  }
};

module.exports = {
  getTrendingHashtags,
  getPostsByHashtag,
  extractHashtags,
  extractMentions,
  processMentions
};

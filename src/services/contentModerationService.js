const Post = require('../models/Post');
const User = require('../models/User');

const detectSpam = (content) => {
  const spamPatterns = [
    /buy now/gi,
    /click here/gi,
    /limited time/gi,
    /act now/gi,
    /free money/gi,
    /earn \$\d+/gi,
    /http[s]?:\/\/[^\s]{50,}/gi
  ];

  for (const pattern of spamPatterns) {
    if (pattern.test(content)) {
      return true;
    }
  }

  const urlCount = (content.match(/http[s]?:\/\//gi) || []).length;
  if (urlCount > 3) {
    return true;
  }

  const capsRatio = (content.match(/[A-Z]/g) || []).length / content.length;
  if (capsRatio > 0.5 && content.length > 20) {
    return true;
  }

  return false;
};

const detectProfanity = (content) => {
  const profanityList = ['badword1', 'badword2', 'badword3'];
  const lowerContent = content.toLowerCase();

  for (const word of profanityList) {
    if (lowerContent.includes(word)) {
      return true;
    }
  }

  return false;
};

const detectHateSpeech = (content) => {
  const hateSpeechPatterns = [
    /hate/gi,
    /discriminat/gi
  ];

  for (const pattern of hateSpeechPatterns) {
    if (pattern.test(content)) {
      return true;
    }
  }

  return false;
};

const moderatePost = async (postId) => {
  try {
    const post = await Post.findById(postId);
    if (!post) {
      return { approved: false, reason: 'Post not found' };
    }

    if (detectSpam(post.content)) {
      return { approved: false, reason: 'Spam detected' };
    }

    if (detectProfanity(post.content)) {
      return { approved: false, reason: 'Profanity detected' };
    }

    if (detectHateSpeech(post.content)) {
      return { approved: false, reason: 'Hate speech detected' };
    }

    return { approved: true, reason: null };
  } catch (error) {
    console.error('Error moderating post:', error);
    return { approved: false, reason: 'Error during moderation' };
  }
};

const autoModerateContent = async (content, type) => {
  try {
    const checks = {
      spam: detectSpam(content),
      profanity: detectProfanity(content),
      hateSpeech: detectHateSpeech(content)
    };

    const flagged = Object.entries(checks)
      .filter(([key, value]) => value)
      .map(([key]) => key);

    if (flagged.length > 0) {
      console.log(`Content flagged for: ${flagged.join(', ')}`);
      return {
        approved: false,
        flags: flagged,
        action: 'review_required'
      };
    }

    return {
      approved: true,
      flags: [],
      action: 'approved'
    };
  } catch (error) {
    console.error('Error in auto moderation:', error);
    return {
      approved: false,
      flags: ['error'],
      action: 'manual_review'
    };
  }
};

const flagContent = async (contentId, contentType, reason, reporterId) => {
  try {
    console.log(`Content flagged: ${contentType} ${contentId} by ${reporterId} - ${reason}`);

    return {
      success: true,
      message: 'Content flagged for review'
    };
  } catch (error) {
    console.error('Error flagging content:', error);
    return {
      success: false,
      message: 'Error flagging content'
    };
  }
};

module.exports = {
  detectSpam,
  detectProfanity,
  detectHateSpeech,
  moderatePost,
  autoModerateContent,
  flagContent
};

const Post = require('../models/Post');
const User = require('../models/User');
const Comment = require('../models/Comment');
const { getCache, setCache, deleteCache, clearCachePattern } = require('../config/cache');

const createPost = async (req, res) => {
  try {
    const { content, media, visibility, allowedUsers, tags, location, feeling, group } = req.body;

    const post = new Post({
      author: req.userId,
      content,
      media,
      visibility,
      allowedUsers,
      tags,
      location,
      feeling,
      group
    });

    await post.save();
    await clearCachePattern('feed:*');

    const populatedPost = await Post.findById(post._id)
      .populate('author', 'username firstName lastName avatar isVerified')
      .populate('tags', 'username firstName lastName avatar');

    res.status(201).json({ message: 'Post created successfully', post: populatedPost });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const getPost = async (req, res) => {
  try {
    const { postId } = req.params;
    const cacheKey = `post:${postId}`;

    let post = await getCache(cacheKey);
    if (!post) {
      post = await Post.findById(postId)
        .populate('author', 'username firstName lastName avatar isVerified')
        .populate('tags', 'username firstName lastName avatar')
        .populate({
          path: 'comments',
          populate: {
            path: 'author',
            select: 'username firstName lastName avatar isVerified'
          }
        });

      if (!post) {
        return res.status(404).json({ message: 'Post not found' });
      }

      await setCache(cacheKey, post, 300);
    }

    res.json(post);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const updatePost = async (req, res) => {
  try {
    const { postId } = req.params;
    const { content, media, visibility, allowedUsers } = req.body;

    const post = await Post.findById(postId);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    if (post.author.toString() !== req.userId) {
      return res.status(403).json({ message: 'Not authorized to update this post' });
    }

    if (content && content !== post.content) {
      post.editHistory.push({ content: post.content, editedAt: Date.now() });
      post.content = content;
      post.isEdited = true;
    }

    if (media) post.media = media;
    if (visibility) post.visibility = visibility;
    if (allowedUsers) post.allowedUsers = allowedUsers;

    await post.save();
    await deleteCache(`post:${postId}`);
    await clearCachePattern('feed:*');

    res.json({ message: 'Post updated successfully', post });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const deletePost = async (req, res) => {
  try {
    const { postId } = req.params;

    const post = await Post.findById(postId);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    if (post.author.toString() !== req.userId) {
      return res.status(403).json({ message: 'Not authorized to delete this post' });
    }

    await Comment.deleteMany({ post: postId });
    await Post.findByIdAndDelete(postId);

    await deleteCache(`post:${postId}`);
    await clearCachePattern('feed:*');

    res.json({ message: 'Post deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const likePost = async (req, res) => {
  try {
    const { postId } = req.params;

    const post = await Post.findById(postId);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    const likeIndex = post.likes.findIndex(like => like.user.toString() === req.userId);

    if (likeIndex > -1) {
      post.likes.splice(likeIndex, 1);
      await post.save();
      await deleteCache(`post:${postId}`);
      return res.json({ message: 'Post unliked', liked: false, likesCount: post.likes.length });
    }

    post.likes.push({ user: req.userId });
    await post.save();
    await deleteCache(`post:${postId}`);

    res.json({ message: 'Post liked', liked: true, likesCount: post.likes.length });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const sharePost = async (req, res) => {
  try {
    const { postId } = req.params;

    const post = await Post.findById(postId);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    const shareIndex = post.shares.findIndex(share => share.user.toString() === req.userId);
    if (shareIndex > -1) {
      return res.status(400).json({ message: 'Post already shared' });
    }

    post.shares.push({ user: req.userId });
    await post.save();
    await deleteCache(`post:${postId}`);

    res.json({ message: 'Post shared successfully', sharesCount: post.shares.length });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const getUserPosts = async (req, res) => {
  try {
    const { userId } = req.params;
    const { limit = 20, skip = 0 } = req.query;

    const posts = await Post.find({ author: userId, isArchived: false })
      .populate('author', 'username firstName lastName avatar isVerified')
      .populate('tags', 'username firstName lastName avatar')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip(parseInt(skip));

    res.json(posts);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const pinPost = async (req, res) => {
  try {
    const { postId } = req.params;

    const post = await Post.findById(postId);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    if (post.author.toString() !== req.userId) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    post.isPinned = !post.isPinned;
    await post.save();
    await deleteCache(`post:${postId}`);

    res.json({ message: post.isPinned ? 'Post pinned' : 'Post unpinned', post });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const archivePost = async (req, res) => {
  try {
    const { postId } = req.params;

    const post = await Post.findById(postId);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    if (post.author.toString() !== req.userId) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    post.isArchived = !post.isArchived;
    await post.save();
    await deleteCache(`post:${postId}`);
    await clearCachePattern('feed:*');

    res.json({ message: post.isArchived ? 'Post archived' : 'Post unarchived', post });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

module.exports = {
  createPost,
  getPost,
  updatePost,
  deletePost,
  likePost,
  sharePost,
  getUserPosts,
  pinPost,
  archivePost
};

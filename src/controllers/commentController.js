const Comment = require('../models/Comment');
const Post = require('../models/Post');
const { deleteCache } = require('../config/cache');

const createComment = async (req, res) => {
  try {
    const { postId } = req.params;
    const { content, parentComment, media } = req.body;

    const post = await Post.findById(postId);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    const comment = new Comment({
      post: postId,
      author: req.userId,
      content,
      parentComment,
      media
    });

    await comment.save();

    if (parentComment) {
      const parent = await Comment.findById(parentComment);
      if (parent) {
        parent.replies.push(comment._id);
        await parent.save();
      }
    } else {
      post.comments.push(comment._id);
      await post.save();
    }

    await deleteCache(`post:${postId}`);

    const populatedComment = await Comment.findById(comment._id)
      .populate('author', 'username firstName lastName avatar isVerified');

    res.status(201).json({ message: 'Comment created successfully', comment: populatedComment });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const getComments = async (req, res) => {
  try {
    const { postId } = req.params;
    const { limit = 20, skip = 0 } = req.query;

    const comments = await Comment.find({ post: postId, parentComment: null })
      .populate('author', 'username firstName lastName avatar isVerified')
      .populate({
        path: 'replies',
        populate: {
          path: 'author',
          select: 'username firstName lastName avatar isVerified'
        }
      })
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip(parseInt(skip));

    res.json(comments);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const updateComment = async (req, res) => {
  try {
    const { commentId } = req.params;
    const { content } = req.body;

    const comment = await Comment.findById(commentId);
    if (!comment) {
      return res.status(404).json({ message: 'Comment not found' });
    }

    if (comment.author.toString() !== req.userId) {
      return res.status(403).json({ message: 'Not authorized to update this comment' });
    }

    comment.editHistory.push({ content: comment.content, editedAt: Date.now() });
    comment.content = content;
    comment.isEdited = true;

    await comment.save();
    await deleteCache(`post:${comment.post}`);

    res.json({ message: 'Comment updated successfully', comment });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const deleteComment = async (req, res) => {
  try {
    const { commentId } = req.params;

    const comment = await Comment.findById(commentId);
    if (!comment) {
      return res.status(404).json({ message: 'Comment not found' });
    }

    if (comment.author.toString() !== req.userId) {
      return res.status(403).json({ message: 'Not authorized to delete this comment' });
    }

    if (comment.parentComment) {
      await Comment.findByIdAndUpdate(comment.parentComment, {
        $pull: { replies: commentId }
      });
    } else {
      await Post.findByIdAndUpdate(comment.post, {
        $pull: { comments: commentId }
      });
    }

    await Comment.deleteMany({ parentComment: commentId });
    await Comment.findByIdAndDelete(commentId);

    await deleteCache(`post:${comment.post}`);

    res.json({ message: 'Comment deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const likeComment = async (req, res) => {
  try {
    const { commentId } = req.params;

    const comment = await Comment.findById(commentId);
    if (!comment) {
      return res.status(404).json({ message: 'Comment not found' });
    }

    const likeIndex = comment.likes.findIndex(like => like.user.toString() === req.userId);

    if (likeIndex > -1) {
      comment.likes.splice(likeIndex, 1);
      await comment.save();
      await deleteCache(`post:${comment.post}`);
      return res.json({ message: 'Comment unliked', liked: false, likesCount: comment.likes.length });
    }

    comment.likes.push({ user: req.userId });
    await comment.save();
    await deleteCache(`post:${comment.post}`);

    res.json({ message: 'Comment liked', liked: true, likesCount: comment.likes.length });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

module.exports = {
  createComment,
  getComments,
  updateComment,
  deleteComment,
  likeComment
};

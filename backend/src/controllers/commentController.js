import Comment from '../models/Comment.js';
import Post from '../models/Post.js';
import User from '../models/User.js';

export const addComment = async (req, res) => {
  try {
    const { postId, content } = req.body;
    if (!postId || !content) return res.status(400).json({ message: 'Post ID and content required.' });
    const comment = await Comment.create({
      userId: req.user.id,
      postId,
      content,
    });
    // Emit a notification to the post owner
    const post = await Post.findByPk(postId);
    if (post && post.userId !== req.user.id) {
      const io = req.app.get('io');
      if (io) {
        io.to(String(post.userId)).emit('newNotification');
      }
    }
    res.status(201).json(comment);
  } catch (err) {
    res.status(500).json({ message: 'Failed to add comment', error: err.message });
  }
};

export const getComments = async (req, res) => {
  try {
    const { postId } = req.params;
    const comments = await Comment.findAll({
      where: { postId },
      include: [{ model: User, as: 'author', attributes: ['id', 'full_name', 'grade', 'school'] }],
      order: [['createdAt', 'ASC']],
    });
    res.json(comments);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch comments', error: err.message });
  }
};

export const deleteComment = async (req, res) => {
  try {
    const { commentId } = req.params;
    const comment = await Comment.findByPk(commentId);
    if (!comment) return res.status(404).json({ message: 'Comment not found.' });
    if (comment.userId !== req.user.id) return res.status(403).json({ message: 'Unauthorized.' });
    await comment.destroy();
    res.json({ message: 'Comment deleted.' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to delete comment', error: err.message });
  }
};

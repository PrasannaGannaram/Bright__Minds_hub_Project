import Like from '../models/Like.js';
import Post from '../models/Post.js';
import User from '../models/User.js';
import { Op } from 'sequelize';

export const likePost = async (req, res) => {
  try {
    const { postId } = req.body;
    if (!postId) return res.status(400).json({ message: 'Post ID required.' });
    // Prevent duplicate likes
    const existing = await Like.findOne({ where: { userId: req.user.id, postId } });
    if (existing) return res.status(400).json({ message: 'Already liked.' });
    const like = await Like.create({ userId: req.user.id, postId });
    // Emit a notification to the post owner
    const post = await Post.findByPk(postId);
    if (post && post.userId !== req.user.id) {
      const io = req.app.get('io');
      if (io) {
        io.to(String(post.userId)).emit('newNotification');
      }
    }
    res.status(201).json(like);
  } catch (err) {
    res.status(500).json({ message: 'Failed to like post', error: err.message });
  }
};

export const unlikePost = async (req, res) => {
  try {
    const { postId } = req.body;
    await Like.destroy({ where: { userId: req.user.id, postId } });
    res.json({ message: 'Unliked.' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to unlike post', error: err.message });
  }
};

export const getLikesReceived = async (req, res) => {
  try {
    // Users who liked my posts
    const likes = await Like.findAll({
      include: [
        { model: Post, where: { userId: req.user.id }, attributes: ['id', 'content'] },
        { model: User, attributes: ['id', 'full_name', 'grade', 'school'] },
      ],
      order: [['createdAt', 'DESC']],
    });
    res.json(likes);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch likes received', error: err.message });
  }
};

export const getMyLikes = async (req, res) => {
  try {
    // Posts I liked
    const likes = await Like.findAll({
      where: { userId: req.user.id },
      include: [
        { model: Post, attributes: ['id', 'content'] },
      ],
      order: [['createdAt', 'DESC']],
    });
    res.json(likes);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch my likes', error: err.message });
  }
};

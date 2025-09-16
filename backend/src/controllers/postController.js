import Post from '../models/Post.js';
import User from '../models/User.js';
import { Op } from 'sequelize';

export const createPost = async (req, res) => {
  try {
    const { content, mediaUrl, projectLink } = req.body;
    if (!content) return res.status(400).json({ message: 'Content required.' });
    let fileUrl = mediaUrl;
    if (req.file) {
      // Save file path relative to backend root (or adjust as needed)
      fileUrl = `/uploads/${req.file.filename}`;
    }
    const post = await Post.create({
      content,
      mediaUrl: fileUrl,
      projectLink,
      userId: req.user.id
    });
    res.status(201).json(post);
  } catch (err) {
    res.status(500).json({ message: 'Failed to create post', error: err.message });
  }
};

export const getMyPosts = async (req, res) => {
  try {
    const posts = await Post.findAll({
      where: { userId: req.user.id },
      include: [{ model: User, as: 'author', attributes: ['id', 'full_name', 'grade', 'school', 'profilePic'] }],
      order: [['createdAt', 'DESC']]
    });
    res.json(posts);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch posts', error: err.message });
  }
};

export const getOtherPosts = async (req, res) => {
  try {
    const posts = await Post.findAll({
      where: { userId: { [Op.ne]: req.user.id } },
      include: [{ model: User, as: 'author', attributes: ['id', 'full_name', 'grade', 'school', 'profilePic'] }],
      order: [['createdAt', 'DESC']]
    });
    res.json(posts);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch posts', error: err.message });
  }
};

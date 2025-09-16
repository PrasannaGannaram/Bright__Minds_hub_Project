import Share from '../models/Share.js';
import Post from '../models/Post.js';
import User from '../models/User.js';

export const sharePost = async (req, res) => {
  try {
    const { postId } = req.body;
    if (!postId) return res.status(400).json({ message: 'Post ID required.' });
    // Prevent duplicate shares by same user
    const existing = await Share.findOne({ where: { userId: req.user.id, postId } });
    if (existing) return res.status(400).json({ message: 'Already shared.' });
    const share = await Share.create({ userId: req.user.id, postId });
    res.status(201).json(share);
  } catch (err) {
    res.status(500).json({ message: 'Failed to share post', error: err.message });
  }
};

export const getShares = async (req, res) => {
  try {
    const { postId } = req.params;
    const shares = await Share.findAll({
      where: { postId },
      include: [{ model: User, as: 'sharer', attributes: ['id', 'full_name', 'grade', 'school'] }],
      order: [['createdAt', 'ASC']],
    });
    res.json(shares);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch shares', error: err.message });
  }
};

import express from 'express';
import User from '../models/User.js';
import authenticate from '../middleware/authenticate.js';
const router = express.Router();

// GET /api/user/me - Get current user profile
router.get('/me', authenticate, async (req, res) => {
  try {
    const user = await User.findByPk(req.user.id, {
      attributes: ['id', 'full_name', 'grade', 'school', 'email', 'profilePic']
    });
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/user/interests - Get user interests
router.get('/interests', authenticate, async (req, res) => {
  try {
    const user = await User.findByPk(req.user.id, { attributes: ['interests'] });
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json({ interests: user.interests || [] });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// POST /api/user/interests - Update user interests
router.post('/interests', authenticate, async (req, res) => {
  try {
    const { interests } = req.body;
    if (!Array.isArray(interests)) {
      return res.status(400).json({ message: 'Interests must be an array of strings.' });
    }
    const user = await User.findByPk(req.user.id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    user.interests = interests;
    await user.save();
    res.json({ interests: user.interests });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;

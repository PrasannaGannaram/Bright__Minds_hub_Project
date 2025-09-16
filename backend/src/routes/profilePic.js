import express from 'express';
import multer from 'multer';
import path from 'path';
import User from '../models/User.js';
import { verifyToken } from '../middleware/authMiddleware.js';

const router = express.Router();

// Configure multer storage
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, path.resolve('uploads'));
  },
  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname);
    cb(null, `user_${req.user.id}_${Date.now()}${ext}`);
  },
});
const upload = multer({ storage });

// Upload profile picture
router.post('/', verifyToken, upload.single('profilePic'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'No file uploaded.' });
    const user = await User.findByPk(req.user.id);
    if (!user) return res.status(404).json({ message: 'User not found.' });
    user.profilePic = `/uploads/${req.file.filename}`;
    await user.save();
    res.json({ profilePic: user.profilePic });
  } catch (err) {
    res.status(500).json({ message: 'Failed to upload profile picture.', error: err.message });
  }
});

export default router;

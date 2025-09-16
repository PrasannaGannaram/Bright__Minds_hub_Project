import express from 'express';
import { createPost, getMyPosts, getOtherPosts } from '../controllers/postController.js';
import { verifyToken } from '../middleware/authMiddleware.js';
import upload from '../middleware/uploadMiddleware.js';
const router = express.Router();

router.post('/', verifyToken, upload.single('file'), createPost);
router.get('/my', verifyToken, getMyPosts);
router.get('/others', verifyToken, getOtherPosts);

export default router;

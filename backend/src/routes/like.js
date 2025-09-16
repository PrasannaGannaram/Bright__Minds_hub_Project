import express from 'express';
import { verifyToken } from '../middleware/authMiddleware.js';
import { likePost, unlikePost, getLikesReceived, getMyLikes } from '../controllers/likeController.js';
const router = express.Router();

router.post('/like', verifyToken, likePost);
router.post('/unlike', verifyToken, unlikePost);
router.get('/received', verifyToken, getLikesReceived);
router.get('/my', verifyToken, getMyLikes);

export default router;

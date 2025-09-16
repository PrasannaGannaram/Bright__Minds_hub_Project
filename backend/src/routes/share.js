import express from 'express';
import { verifyToken } from '../middleware/authMiddleware.js';
import { sharePost, getShares } from '../controllers/shareController.js';
const router = express.Router();

router.post('/', verifyToken, sharePost);
router.get('/:postId', verifyToken, getShares);

export default router;

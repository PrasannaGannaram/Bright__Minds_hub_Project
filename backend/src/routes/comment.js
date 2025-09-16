import express from 'express';
import { verifyToken } from '../middleware/authMiddleware.js';
import { addComment, getComments, deleteComment } from '../controllers/commentController.js';
const router = express.Router();

router.post('/', verifyToken, addComment);
router.get('/:postId', verifyToken, getComments);
router.delete('/:commentId', verifyToken, deleteComment);

export default router;

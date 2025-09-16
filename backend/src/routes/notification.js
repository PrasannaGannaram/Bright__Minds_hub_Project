import express from 'express';
import { verifyToken } from '../middleware/authMiddleware.js';
import { getNotifications, markAsRead, getUnreadCount, clearAllNotifications, markAllEventsRead } from '../controllers/notificationController.js';

const router = express.Router();

router.get('/', verifyToken, getNotifications);
router.post('/:id/read', verifyToken, markAsRead);
router.get('/unread-count', verifyToken, getUnreadCount);
router.post('/mark-events-read', verifyToken, markAllEventsRead);
router.delete('/clear', verifyToken, clearAllNotifications);

export default router;

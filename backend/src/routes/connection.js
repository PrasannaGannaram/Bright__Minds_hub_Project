import express from 'express';
import { verifyToken } from '../middleware/authMiddleware.js';
import {
  sendRequest,
  acceptRequest,
  rejectRequest,
  getMyConnections,
  getPendingRequests,
  searchUsers
} from '../controllers/connectionController.js';
const router = express.Router();

router.post('/request', verifyToken, sendRequest);
router.post('/accept', verifyToken, acceptRequest);
router.post('/reject', verifyToken, rejectRequest);
router.get('/my', verifyToken, getMyConnections);
router.get('/pending', verifyToken, getPendingRequests);
router.get('/search', verifyToken, searchUsers);

export default router;

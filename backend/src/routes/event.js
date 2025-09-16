import express from 'express';
import { getUpcomingEvents, createEvent, deleteFirstUpcomingEvent, deleteEventByTitleAndDate, deleteEventById } from '../controllers/eventController.js';
import { fetchStudentEvents } from '../controllers/aiEventsController.js';
import { verifyToken } from '../middleware/authMiddleware.js';
const router = express.Router();

router.get('/', verifyToken, getUpcomingEvents);
router.post('/', verifyToken, createEvent); // For now, all authenticated users can create events
router.delete('/first', verifyToken, deleteFirstUpcomingEvent);
router.delete('/by-title-date', verifyToken, deleteEventByTitleAndDate);
router.delete('/:id', verifyToken, deleteEventById);
router.get('/ai-student-events', fetchStudentEvents);

export default router;

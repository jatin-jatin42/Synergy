import { Router } from 'express';
import { protect } from '../middleware/auth.middleware';
import {
  createMeeting,
  getMeetings,
  getMeetingById,
  updateMeeting,
  deleteMeeting,
  getUpcomingMeetings,
  getMonthlyMeetings,
} from '../controllers/meetings.controller';

const router = Router();

// Create a new meeting (authenticated users)
router.post('/', protect, createMeeting);

// Get all meetings with filters (for authenticated user)
router.get('/', protect, getMeetings);

// Get upcoming meetings (for authenticated user)
router.get('/upcoming', protect, getUpcomingMeetings);

// Get meetings for a specific month (calendar view)
router.get('/calendar/monthly', protect, getMonthlyMeetings);

// Get single meeting by ID (authenticated user)
router.get('/:id', protect, getMeetingById);

// Update meeting (only organizer)
router.patch('/:id', protect, updateMeeting);

// Delete meeting (only organizer)
router.delete('/:id', protect, deleteMeeting);

export default router;

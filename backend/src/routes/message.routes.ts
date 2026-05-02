import express from 'express';
import { protect } from '../middleware/auth.middleware';
import {
  // Individual messages
  sendIndividualMessage,
  getIndividualMessages,
  getIndividualConversations,
  
  // Team messages
  sendTeamMessage,
  getTeamMessages,
  getTeamConversations,
  
  // Universal
  clearConversation,
} from '../controllers/message.controller';

const router = express.Router();

// Protect all routes with auth middleware
router.use(protect);

// ========================
// INDIVIDUAL MESSAGES (1:1)
// ========================

// Send message to individual
router.post('/send/:recipientId', sendIndividualMessage);

// Get messages with specific user (1:1 conversation)
router.get('/:userId', getIndividualMessages);

// Get all individual conversations
router.get('/conversations/individual/list', getIndividualConversations);

// ========================
// TEAM MESSAGES
// ========================

// Get all team conversations
router.get('/conversations/team/list', getTeamConversations);

// Send message to team
router.post('/team/:teamId/send', sendTeamMessage);

// Get team messages
router.get('/team/:teamId', getTeamMessages);

// ========================
// UNIVERSAL
// ======================== 73339444120

// Clear/delete conversation (individual or team)
router.post('/clear', clearConversation);

export default router;
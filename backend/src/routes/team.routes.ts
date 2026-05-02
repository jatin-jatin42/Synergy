import express from 'express';
import { getTeams, createTeam, updateTeam, deleteTeam } from '../controllers/team.controller';
import { protect } from '../middleware/auth.middleware';
import { authorize } from '../middleware/role.middleware';

const router = express.Router();

router.get('/', protect, getTeams);
router.post('/', protect, authorize('ADMIN', 'MANAGER'), createTeam);
router.patch('/:id', protect, authorize('ADMIN', 'MANAGER'), updateTeam);
router.delete('/:id', protect, authorize('ADMIN'), deleteTeam);

export default router;
import { Router } from 'express';
import { 
  promoteToManager,
  assignManager,
  deactivateUser,
  activateUser,
  createTeam,
  getUsers,
  editUser,
  getTeams,
  editTeam,
  getTeamById,
  deleteTeam,
  getUserStats
} from '../controllers/user.controller';
import { protect, adminOnly } from '../middleware/auth.middleware';

const router = Router();

// User management routes
router.patch('/:id/promote', protect, adminOnly, promoteToManager);
router.patch('/:id/assign-manager', protect, adminOnly, assignManager);
router.patch('/:id/deactivate', protect, adminOnly, deactivateUser);
router.patch('/:id/activate', protect, adminOnly, activateUser);

// Stats endpoint - MUST be before '/:id' to avoid route conflicts
router.get('/stats', protect, getUserStats);

// Get all users
router.get('/', protect, getUsers);

// Edit user
router.patch('/:id', protect, editUser);

// Team routes
// Create team - ADMIN ONLY ✅
router.post('/teams/create', protect, adminOnly, createTeam);

// Get all teams
router.get('/teams', protect, getTeams);

// Get single team by ID
router.get('/teams/:id', protect, getTeamById);

// Edit team - ADMIN or MANAGER who owns the team
router.patch('/teams/:id', protect, editTeam);

// Delete team - ADMIN ONLY ✅
router.delete('/teams/:id', protect, adminOnly, deleteTeam);

export default router;
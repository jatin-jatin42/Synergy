import { Router } from 'express';
import {
  getAllTools,
  createTool,
  deleteTool,
  getToolById,
  updateTool
} from '../controllers/toolResource.controller';
import { protect } from '../middleware/auth.middleware';
import { authorize } from '../middleware/role.middleware';

const router = Router();

router.use(protect);

// Read (All Roles)
router.get('/', getAllTools);
router.get('/:id', getToolById);

// Write (Admin/Manager Only)
router.post('/', authorize('ADMIN', 'MANAGER'), createTool);
router.put('/:id', authorize('ADMIN', 'MANAGER'), updateTool);
router.delete('/:id', authorize('ADMIN', 'MANAGER'), deleteTool);

export default router;

import { Router } from 'express';
import {
  getAllResources,
  createResource,
  likeResource,
  deleteResource,
  getResourceById, 
  updateResource,  
  trackView
} from '../controllers/learningResource.controller';
import { protect } from '../middleware/auth.middleware';
import { authorize } from '../middleware/role.middleware';

const router = Router();

router.use(protect);

// Read (All Roles)
router.get('/', getAllResources);
router.get('/:id', getResourceById);

// Write (Admin/Manager Only)
router.post('/', authorize('ADMIN', 'MANAGER'), createResource);
router.put('/:id', authorize('ADMIN', 'MANAGER'), updateResource);
router.delete('/:id', authorize('ADMIN', 'MANAGER'), deleteResource);

// Interact (All Roles)
router.post('/:id/like', likeResource);
router.patch('/:id/view', trackView);

export default router;

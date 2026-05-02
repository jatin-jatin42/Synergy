import { Router } from 'express';
import {
  createDailyUpdate,
  getDailyUpdates,
  reviewDailyUpdate,
  getDailyUpdateById,
  updateDailyUpdate,
  deleteDailyUpdate 
} from '../controllers/dailyUpdate.controller';
import { protect } from '../middleware/auth.middleware';
import { authorize } from '../middleware/role.middleware';

const router = Router();

// 1. Protect all routes
router.use(protect);

// Route: /api/daily-updates
router
  .route('/')
  // GET: Manager (My Team's Updates), Employee (My Updates)
  .get(getDailyUpdates)
  // POST: Employees and Interns create DRAFT updates
  .post(authorize('EMPLOYEE', 'INTERN'), createDailyUpdate);

// Route: /api/daily-updates/:id
router
  .route('/:id')
  // GET single daily update
  .get(getDailyUpdateById)
  // PUT: Update Draft OR Submit (Change status to PENDING)
  .put(authorize('EMPLOYEE', 'INTERN', 'MANAGER'), updateDailyUpdate)
  // DELETE: Delete Draft (Employee/Intern only for their own)
  .delete(authorize('EMPLOYEE', 'INTERN'), deleteDailyUpdate);

// Route: /api/daily-updates/:id/review
// PATCH: Only Managers review updates (approve/reject/flag)
router.patch('/:id/review', authorize('MANAGER'), reviewDailyUpdate);

export default router;
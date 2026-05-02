import { Router } from 'express';
import {
  createTask,
  getTasks,
  updateTask,
  getTaskById,
  deleteTask
} from '../controllers/task.controller';
import { protect } from '../middleware/auth.middleware';
import { authorize } from '../middleware/role.middleware';

const router = Router();

// 1. Protect all routes (User must be logged in)
router.use(protect);

// Route: /api/tasks
router.route('/')
  // GET: All roles can view tasks (Controller handles filtering)
  .get(getTasks)
  
  // POST: All roles can ATTEMPT to create. 
  // Controller blocks Employees from creating Main Tasks, but allows Subtasks.
  .post(createTask); 

// Route: /api/tasks/:id
router.route('/:id')
  .get(getTaskById)
  // PUT: All roles can update (Controller handles restrictions)
  .put(updateTask)
  
  // DELETE: All roles can ATTEMPT to delete.
  // Controller allows Employees to delete ONLY their own subtasks.
  .delete(deleteTask);

export default router;
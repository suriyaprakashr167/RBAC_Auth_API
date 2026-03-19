import { Router } from 'express';
import { verifyToken } from '../middlewares/auth';
import { requireRole } from '../middlewares/rbac';
import * as tasksController from '../controllers/tasks.controller';

const router = Router();

// Admin only routes
router.post(
  '/',
  verifyToken,
  requireRole('ADMIN'),
  tasksController.createTaskHandler
);

router.get(
  '/',
  verifyToken,
  requireRole('ADMIN'),
  tasksController.getAllTasksHandler
);

// User/Both routes
router.get(
  '/my-tasks',
  verifyToken,
  tasksController.getMyTasksHandler
);

router.put(
  '/:id/status',
  verifyToken,
  tasksController.updateTaskStatusHandler
);

export default router;

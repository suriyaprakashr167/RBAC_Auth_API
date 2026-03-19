import { Router } from 'express';
import {
  getMeHandler,
  getUsersHandler,
  updateRoleHandler,
  deleteUserHandler,
  getDashboardHandler,
} from '../controllers/user.controller';
import { verifyToken } from '../middlewares/auth';
import { requireRole } from '../middlewares/rbac';
import { validate } from '../middlewares/validate';
import { updateRoleSchema } from '../schemas/user.schema';

const router = Router();

// All routes require authentication
router.use(verifyToken);

router.get('/me', getMeHandler);
router.get('/dashboard', getDashboardHandler);

// ADMIN only routes
router.get('/', requireRole('ADMIN'), getUsersHandler);
router.patch('/:id/role', requireRole('ADMIN'), validate(updateRoleSchema), updateRoleHandler);
router.delete('/:id', requireRole('ADMIN'), deleteUserHandler);

export default router;

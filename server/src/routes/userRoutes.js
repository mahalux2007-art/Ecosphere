import { Router } from 'express';
import { body, param } from 'express-validator';
import {
  getPublicProfile,
  getMyProfile,
  updateMyProfile,
  getMyActivity,
  getMyAchievements,
} from '../controllers/userController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';

const router = Router();

// Specific /me/* routes must be registered before the generic /:id route.
router.get('/me', protect, getMyProfile);
router.patch(
  '/me',
  protect,
  [
    body('name').optional().trim().isLength({ min: 2, max: 80 }),
    body('department').optional({ checkFalsy: true }).trim().isLength({ max: 120 }),
    body('avatar').optional({ checkFalsy: true }).trim().isURL().withMessage('Avatar must be a valid URL'),
  ],
  validate,
  updateMyProfile
);
router.get('/me/activity', protect, getMyActivity);
router.get('/me/achievements', protect, getMyAchievements);

router.get('/:id', [param('id').isMongoId()], validate, getPublicProfile);

export default router;

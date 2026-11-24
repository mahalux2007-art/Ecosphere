import { Router } from 'express';
import { body } from 'express-validator';
import { classifyReport, sustainabilityAdvice } from '../controllers/aiController.js';
import { REPORT_CATEGORIES } from '../models/Report.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import { aiRateLimiter } from '../middleware/rateLimiters.js';

const router = Router();

router.post(
  '/classify-report',
  protect,
  aiRateLimiter,
  [
    body('title').trim().isLength({ min: 3, max: 140 }),
    body('description').trim().isLength({ min: 10, max: 2000 }),
    body('category').optional({ checkFalsy: true }).isIn(REPORT_CATEGORIES),
  ],
  validate,
  classifyReport
);

router.post(
  '/sustainability-advice',
  protect,
  aiRateLimiter,
  [
    body('description').trim().isLength({ min: 10, max: 2000 }),
    body('category').optional({ checkFalsy: true }).trim().isLength({ max: 60 }),
    body('context').optional({ checkFalsy: true }).trim().isLength({ max: 1000 }),
  ],
  validate,
  sustainabilityAdvice
);

export default router;

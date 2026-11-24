import { Router } from 'express';
import { body, param, query } from 'express-validator';
import {
  createReport,
  getReports,
  getMyReports,
  getReportById,
  updateReport,
  updateReportStatus,
  deleteReport,
  toggleUpvote,
} from '../controllers/reportController.js';
import { REPORT_CATEGORIES, REPORT_STATUSES } from '../models/Report.js';
import { protect } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/roleMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';

const router = Router();

const createValidators = [
  body('title').trim().isLength({ min: 5, max: 140 }),
  body('description').trim().isLength({ min: 10, max: 2000 }),
  body('category').isIn(REPORT_CATEGORIES),
  body('location').trim().isLength({ min: 1, max: 160 }),
  body('imageUrl').optional({ checkFalsy: true }).trim().isURL(),
];

const updateValidators = [
  body('title').optional().trim().isLength({ min: 5, max: 140 }),
  body('description').optional().trim().isLength({ min: 10, max: 2000 }),
  body('category').optional().isIn(REPORT_CATEGORIES),
  body('location').optional().trim().isLength({ min: 1, max: 160 }),
  body('imageUrl').optional({ checkFalsy: true }).trim().isURL(),
];

const statusValidators = [
  body('status').isIn(REPORT_STATUSES),
  body('moderatorNotes').optional({ checkFalsy: true }).trim().isLength({ max: 1000 }),
];

const listValidators = [
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 50 }),
  query('category').optional().isIn(REPORT_CATEGORIES),
  query('status').optional().isIn(REPORT_STATUSES),
  query('sort').optional().isIn(['newest', 'mostUpvoted']),
];

// Order matters: static sub-paths before the generic /:id route.
router.get('/my', protect, getMyReports);
router.get('/', listValidators, validate, getReports);
router.post('/', protect, createValidators, validate, createReport);

router.get('/:id', [param('id').isMongoId()], validate, getReportById);
router.patch('/:id', protect, [param('id').isMongoId(), ...updateValidators], validate, updateReport);
router.patch(
  '/:id/status',
  protect,
  requireRole('moderator'),
  [param('id').isMongoId(), ...statusValidators],
  validate,
  updateReportStatus
);
router.delete('/:id', protect, [param('id').isMongoId()], validate, deleteReport);
router.post('/:id/upvote', protect, [param('id').isMongoId()], validate, toggleUpvote);

export default router;

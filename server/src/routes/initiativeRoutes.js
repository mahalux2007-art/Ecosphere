import { Router } from 'express';
import { body, param, query } from 'express-validator';
import {
  createInitiative,
  getInitiatives,
  getInitiativeById,
  joinInitiative,
  leaveInitiative,
  updateInitiative,
  updateInitiativeStatus,
} from '../controllers/initiativeController.js';
import { INITIATIVE_STATUSES } from '../models/Initiative.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';

const router = Router();

const createValidators = [
  body('title').trim().isLength({ min: 3, max: 140 }),
  body('description').trim().isLength({ min: 10, max: 2000 }),
  body('category').optional({ checkFalsy: true }).trim().isLength({ max: 60 }),
  body('location').trim().isLength({ min: 1, max: 160 }),
  body('eventDate').isISO8601().withMessage('eventDate must be a valid date'),
  body('maxParticipants').optional({ checkFalsy: true }).isInt({ min: 1 }),
];

const updateValidators = [
  body('title').optional().trim().isLength({ min: 3, max: 140 }),
  body('description').optional().trim().isLength({ min: 10, max: 2000 }),
  body('category').optional({ checkFalsy: true }).trim().isLength({ max: 60 }),
  body('location').optional().trim().isLength({ min: 1, max: 160 }),
  body('eventDate').optional().isISO8601(),
  body('maxParticipants').optional({ checkFalsy: true }).isInt({ min: 1 }),
];

const listValidators = [
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 50 }),
  query('status').optional().isIn(INITIATIVE_STATUSES),
];

router.get('/', listValidators, validate, getInitiatives);
router.post('/', protect, createValidators, validate, createInitiative);

router.get('/:id', [param('id').isMongoId()], validate, getInitiativeById);
router.patch('/:id', protect, [param('id').isMongoId(), ...updateValidators], validate, updateInitiative);
router.patch(
  '/:id/status',
  protect,
  [param('id').isMongoId(), body('status').isIn(INITIATIVE_STATUSES)],
  validate,
  updateInitiativeStatus
);
router.post('/:id/join', protect, [param('id').isMongoId()], validate, joinInitiative);
router.delete('/:id/join', protect, [param('id').isMongoId()], validate, leaveInitiative);

export default router;

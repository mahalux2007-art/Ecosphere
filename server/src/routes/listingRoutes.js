import { Router } from 'express';
import { body, param, query } from 'express-validator';
import {
  createListing,
  getListings,
  getMyListings,
  getListingById,
  updateListing,
  updateListingStatus,
  deleteListing,
  toggleInterest,
} from '../controllers/listingController.js';
import { LISTING_CATEGORIES, LISTING_CONDITIONS, LISTING_TYPES, LISTING_STATUSES } from '../models/Listing.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';

const router = Router();

const createValidators = [
  body('title').trim().isLength({ min: 3, max: 140 }),
  body('description').trim().isLength({ min: 10, max: 2000 }),
  body('category').isIn(LISTING_CATEGORIES),
  body('condition').isIn(LISTING_CONDITIONS),
  body('listingType').isIn(LISTING_TYPES),
  body('imageUrl').optional({ checkFalsy: true }).trim().isURL(),
];

const updateValidators = [
  body('title').optional().trim().isLength({ min: 3, max: 140 }),
  body('description').optional().trim().isLength({ min: 10, max: 2000 }),
  body('category').optional().isIn(LISTING_CATEGORIES),
  body('condition').optional().isIn(LISTING_CONDITIONS),
  body('listingType').optional().isIn(LISTING_TYPES),
  body('imageUrl').optional({ checkFalsy: true }).trim().isURL(),
];

const listValidators = [
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 50 }),
  query('category').optional().isIn(LISTING_CATEGORIES),
  query('condition').optional().isIn(LISTING_CONDITIONS),
  query('status').optional().isIn(LISTING_STATUSES),
];

router.get('/my', protect, getMyListings);
router.get('/', listValidators, validate, getListings);
router.post('/', protect, createValidators, validate, createListing);

router.get('/:id', [param('id').isMongoId()], validate, getListingById);
router.patch('/:id', protect, [param('id').isMongoId(), ...updateValidators], validate, updateListing);
router.patch(
  '/:id/status',
  protect,
  [param('id').isMongoId(), body('status').isIn(LISTING_STATUSES)],
  validate,
  updateListingStatus
);
router.delete('/:id', protect, [param('id').isMongoId()], validate, deleteListing);
router.post('/:id/interest', protect, [param('id').isMongoId()], validate, toggleInterest);

export default router;

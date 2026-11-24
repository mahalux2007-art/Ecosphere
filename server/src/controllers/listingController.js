import asyncHandler from 'express-async-handler';
import Listing from '../models/Listing.js';
import { sendSuccess, ApiError } from '../utils/apiResponse.js';

const SAFE_OWNER_FIELDS = 'name avatar role department';

const ALLOWED_STATUS_TRANSITIONS = {
  Available: ['Reserved', 'Completed'],
  Reserved: ['Available', 'Completed'],
  Completed: [],
};

// POST /api/listings
export const createListing = asyncHandler(async (req, res) => {
  const { title, description, category, condition, listingType, imageUrl } = req.body;

  const listing = await Listing.create({
    title,
    description,
    category,
    condition,
    listingType,
    imageUrl: imageUrl || null,
    owner: req.user._id,
    status: 'Available',
  });

  await listing.populate('owner', SAFE_OWNER_FIELDS);
  sendSuccess(res, { statusCode: 201, message: 'Listing created successfully', data: { listing } });
});

// GET /api/listings
export const getListings = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 50);
  const { category, condition, status, search } = req.query;

  const filter = {};
  if (category) filter.category = category;
  if (condition) filter.condition = condition;
  if (status) filter.status = status;
  if (search) {
    filter.$or = [
      { title: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } },
    ];
  }

  const [listings, total] = await Promise.all([
    Listing.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('owner', SAFE_OWNER_FIELDS),
    Listing.countDocuments(filter),
  ]);

  sendSuccess(res, {
    message: 'Listings retrieved',
    data: { listings },
    meta: { page, limit, total, pages: Math.ceil(total / limit) || 0 },
  });
});

// GET /api/listings/my
export const getMyListings = asyncHandler(async (req, res) => {
  const listings = await Listing.find({ owner: req.user._id })
    .sort({ createdAt: -1 })
    .populate('owner', SAFE_OWNER_FIELDS);
  sendSuccess(res, { message: 'Your listings', data: { listings } });
});

// GET /api/listings/:id
export const getListingById = asyncHandler(async (req, res) => {
  const listing = await Listing.findById(req.params.id).populate('owner', SAFE_OWNER_FIELDS);
  if (!listing) throw new ApiError(404, 'Listing not found.');
  sendSuccess(res, { message: 'Listing details', data: { listing } });
});

// PATCH /api/listings/:id — owner only, only while Available
export const updateListing = asyncHandler(async (req, res) => {
  const listing = await Listing.findById(req.params.id);
  if (!listing) throw new ApiError(404, 'Listing not found.');

  if (String(listing.owner) !== String(req.user._id)) {
    throw new ApiError(403, 'Only the listing owner can edit this listing.');
  }
  if (listing.status !== 'Available') {
    throw new ApiError(409, `Listings can only be edited while Available (current: ${listing.status}).`);
  }

  const allowed = ['title', 'description', 'category', 'condition', 'listingType', 'imageUrl'];
  for (const key of allowed) {
    if (req.body[key] !== undefined) listing[key] = req.body[key];
  }

  await listing.save();
  await listing.populate('owner', SAFE_OWNER_FIELDS);
  sendSuccess(res, { message: 'Listing updated', data: { listing } });
});

// PATCH /api/listings/:id/status — owner only, valid transitions
export const updateListingStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const listing = await Listing.findById(req.params.id);
  if (!listing) throw new ApiError(404, 'Listing not found.');

  if (String(listing.owner) !== String(req.user._id)) {
    throw new ApiError(403, 'Only the listing owner can change its status.');
  }

  const allowedNext = ALLOWED_STATUS_TRANSITIONS[listing.status] || [];
  if (status !== listing.status && !allowedNext.includes(status)) {
    throw new ApiError(409, `Cannot transition listing from "${listing.status}" to "${status}".`);
  }

  listing.status = status;
  await listing.save();

  // NOTE on eco-points: the spec defines a 15-point reward for "completing
  // a resource reuse transaction," but also requires that activities
  // needing verification are never rewarded before that verification
  // happens. Marking a listing Completed here is a one-sided, self-reported
  // action by the owner alone — there is no second party (e.g. the
  // receiving student) confirming the exchange actually took place. Rather
  // than award points on an unverified claim, this reward is intentionally
  // left unwired until a verification step (e.g. confirmation by the
  // interested/receiving user) is added. See README "Known limitations".

  await listing.populate('owner', SAFE_OWNER_FIELDS);
  sendSuccess(res, { message: 'Listing status updated', data: { listing } });
});

// DELETE /api/listings/:id — owner or moderator
export const deleteListing = asyncHandler(async (req, res) => {
  const listing = await Listing.findById(req.params.id);
  if (!listing) throw new ApiError(404, 'Listing not found.');

  const isOwner = String(listing.owner) === String(req.user._id);
  const isModerator = req.user.role === 'moderator';

  if (!isOwner && !isModerator) {
    throw new ApiError(403, 'You do not have permission to delete this listing.');
  }

  await listing.deleteOne();
  sendSuccess(res, { message: 'Listing deleted' });
});

// POST /api/listings/:id/interest — express or withdraw interest
export const toggleInterest = asyncHandler(async (req, res) => {
  const listing = await Listing.findById(req.params.id);
  if (!listing) throw new ApiError(404, 'Listing not found.');

  if (String(listing.owner) === String(req.user._id)) {
    throw new ApiError(400, 'You cannot express interest in your own listing.');
  }

  const userId = String(req.user._id);
  const idx = listing.interestedUsers.findIndex((u) => String(u) === userId);

  let interested;
  if (idx === -1) {
    listing.interestedUsers.push(req.user._id);
    interested = true;
  } else {
    listing.interestedUsers.splice(idx, 1);
    interested = false;
  }

  await listing.save();
  sendSuccess(res, {
    message: interested ? 'Interest registered' : 'Interest withdrawn',
    data: { interested, interestedCount: listing.interestedUsers.length },
  });
});

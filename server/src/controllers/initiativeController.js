import asyncHandler from 'express-async-handler';
import Initiative, { INITIATIVE_STATUSES } from '../models/Initiative.js';
import { sendSuccess, ApiError } from '../utils/apiResponse.js';
import { awardPoints, evaluateAchievements, POINT_RULES, buildDedupeKey } from '../services/pointsService.js';

const SAFE_CREATOR_FIELDS = 'name avatar role department';

const ALLOWED_STATUS_TRANSITIONS = {
  Upcoming: ['Active', 'Completed'],
  Active: ['Completed'],
  Completed: [],
};

// POST /api/initiatives
export const createInitiative = asyncHandler(async (req, res) => {
  const { title, description, category, location, eventDate, maxParticipants } = req.body;

  const initiative = await Initiative.create({
    title,
    description,
    category,
    location,
    eventDate,
    maxParticipants: maxParticipants || null,
    createdBy: req.user._id,
    status: 'Upcoming',
  });

  await initiative.populate('createdBy', SAFE_CREATOR_FIELDS);
  sendSuccess(res, { statusCode: 201, message: 'Initiative created successfully', data: { initiative } });
});

// GET /api/initiatives
export const getInitiatives = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 50);
  const { status, category } = req.query;

  const filter = {};
  if (status) filter.status = status;
  if (category) filter.category = category;

  const [initiatives, total] = await Promise.all([
    Initiative.find(filter)
      .sort({ eventDate: 1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('createdBy', SAFE_CREATOR_FIELDS),
    Initiative.countDocuments(filter),
  ]);

  sendSuccess(res, {
    message: 'Initiatives retrieved',
    data: { initiatives },
    meta: { page, limit, total, pages: Math.ceil(total / limit) || 0 },
  });
});

// GET /api/initiatives/:id
export const getInitiativeById = asyncHandler(async (req, res) => {
  const initiative = await Initiative.findById(req.params.id).populate('createdBy', SAFE_CREATOR_FIELDS);
  if (!initiative) throw new ApiError(404, 'Initiative not found.');
  sendSuccess(res, { message: 'Initiative details', data: { initiative } });
});

// POST /api/initiatives/:id/join
export const joinInitiative = asyncHandler(async (req, res) => {
  const initiative = await Initiative.findById(req.params.id);
  if (!initiative) throw new ApiError(404, 'Initiative not found.');

  const userId = String(req.user._id);
  const alreadyJoined = initiative.participants.some((p) => String(p) === userId);
  if (alreadyJoined) {
    throw new ApiError(409, 'You have already joined this initiative.');
  }
  if (initiative.maxParticipants && initiative.participants.length >= initiative.maxParticipants) {
    throw new ApiError(409, 'This initiative has reached its maximum number of participants.');
  }

  initiative.participants.push(req.user._id);
  await initiative.save();

  await awardPoints({
    userId: req.user._id,
    type: 'initiative_joined',
    points: POINT_RULES.INITIATIVE_JOINED,
    description: `Joined the initiative "${initiative.title}"`,
    relatedEntity: { kind: 'Initiative', item: initiative._id },
    dedupeKey: buildDedupeKey('initiative_joined', req.user._id, initiative._id),
  });
  await evaluateAchievements(req.user._id);

  await initiative.populate('createdBy', SAFE_CREATOR_FIELDS);
  sendSuccess(res, { message: 'Joined initiative', data: { initiative } });
});

// DELETE /api/initiatives/:id/join — leave
export const leaveInitiative = asyncHandler(async (req, res) => {
  const initiative = await Initiative.findById(req.params.id);
  if (!initiative) throw new ApiError(404, 'Initiative not found.');

  const userId = String(req.user._id);
  const idx = initiative.participants.findIndex((p) => String(p) === userId);
  if (idx === -1) {
    throw new ApiError(409, 'You have not joined this initiative.');
  }

  initiative.participants.splice(idx, 1);
  await initiative.save();

  // Points already awarded for joining are not clawed back — this mirrors
  // the "no duplicate rewards" rule rather than a revocation rule, and
  // keeps the points ledger (Activity records) an honest, append-only log.
  await initiative.populate('createdBy', SAFE_CREATOR_FIELDS);
  sendSuccess(res, { message: 'Left initiative', data: { initiative } });
});

// PATCH /api/initiatives/:id — creator or moderator
export const updateInitiative = asyncHandler(async (req, res) => {
  const initiative = await Initiative.findById(req.params.id);
  if (!initiative) throw new ApiError(404, 'Initiative not found.');

  const isCreator = String(initiative.createdBy) === String(req.user._id);
  const isModerator = req.user.role === 'moderator';
  if (!isCreator && !isModerator) {
    throw new ApiError(403, 'Only the initiative creator or a moderator can edit this initiative.');
  }

  const allowed = ['title', 'description', 'category', 'location', 'eventDate', 'maxParticipants'];
  for (const key of allowed) {
    if (req.body[key] !== undefined) initiative[key] = req.body[key];
  }

  await initiative.save();
  await initiative.populate('createdBy', SAFE_CREATOR_FIELDS);
  sendSuccess(res, { message: 'Initiative updated', data: { initiative } });
});

// PATCH /api/initiatives/:id/status — moderator or authorized creator
export const updateInitiativeStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const initiative = await Initiative.findById(req.params.id);
  if (!initiative) throw new ApiError(404, 'Initiative not found.');

  const isCreator = String(initiative.createdBy) === String(req.user._id);
  const isModerator = req.user.role === 'moderator';
  if (!isCreator && !isModerator) {
    throw new ApiError(403, 'Only the initiative creator or a moderator can change its status.');
  }

  if (!INITIATIVE_STATUSES.includes(status)) {
    throw new ApiError(400, `Status must be one of: ${INITIATIVE_STATUSES.join(', ')}`);
  }

  const allowedNext = ALLOWED_STATUS_TRANSITIONS[initiative.status] || [];
  if (status !== initiative.status && !allowedNext.includes(status)) {
    throw new ApiError(409, `Cannot transition initiative from "${initiative.status}" to "${status}".`);
  }

  initiative.status = status;
  await initiative.save();

  if (status === 'Completed') {
    // "Completing a verified initiative" — the creator/moderator marking
    // it Completed here IS the verification step (unlike the listing
    // reuse case, which has no such step), so it's safe to reward
    // participants now.
    await Promise.all(
      initiative.participants.map((participantId) =>
        awardPoints({
          userId: participantId,
          type: 'initiative_completed',
          points: POINT_RULES.INITIATIVE_COMPLETED,
          description: `Completed the initiative "${initiative.title}"`,
          relatedEntity: { kind: 'Initiative', item: initiative._id },
          dedupeKey: buildDedupeKey('initiative_completed', participantId, initiative._id),
        }).then(() => evaluateAchievements(participantId))
      )
    );
  }

  await initiative.populate('createdBy', SAFE_CREATOR_FIELDS);
  sendSuccess(res, { message: 'Initiative status updated', data: { initiative } });
});

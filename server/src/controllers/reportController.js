import asyncHandler from 'express-async-handler';
import Report, { REPORT_STATUSES } from '../models/Report.js';
import { sendSuccess, ApiError } from '../utils/apiResponse.js';
import { awardPoints, logActivity, evaluateAchievements, POINT_RULES, buildDedupeKey } from '../services/pointsService.js';

const SAFE_CREATOR_FIELDS = 'name avatar role department';

// Editing is only allowed while a report is still early in its lifecycle.
const EDITABLE_STATUSES = new Set(['Submitted', 'Under Review']);

// A report may only move "forward"; Resolved is terminal. This keeps the
// moderation history meaningful while still giving moderators enough
// flexibility to correct a premature review.
const ALLOWED_STATUS_TRANSITIONS = {
  Submitted: ['Under Review', 'In Progress', 'Resolved'],
  'Under Review': ['Submitted', 'In Progress', 'Resolved'],
  'In Progress': ['Under Review', 'Resolved'],
  Resolved: [],
};

// POST /api/reports
export const createReport = asyncHandler(async (req, res) => {
  const { title, description, category, location, imageUrl } = req.body;

  const report = await Report.create({
    title,
    description,
    category,
    location,
    imageUrl: imageUrl || null,
    createdBy: req.user._id,
    status: 'Submitted',
  });

  await awardPoints({
    userId: req.user._id,
    type: 'report_submitted',
    points: POINT_RULES.REPORT_SUBMITTED,
    description: `Submitted a report: "${report.title}"`,
    relatedEntity: { kind: 'Report', item: report._id },
    dedupeKey: buildDedupeKey('report_submitted', report._id),
  });
  await evaluateAchievements(req.user._id);

  await report.populate('createdBy', SAFE_CREATOR_FIELDS);
  sendSuccess(res, { statusCode: 201, message: 'Report created successfully', data: { report } });
});

// GET /api/reports
export const getReports = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 50);
  const { category, status, search, sort } = req.query;

  const match = {};
  if (category) match.category = category;
  if (status) match.status = status;
  if (search) {
    match.$or = [
      { title: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } },
    ];
  }

  const sortStage =
    sort === 'mostUpvoted' ? { upvoteCount: -1, createdAt: -1 } : { createdAt: -1 };

  const pipeline = [
    { $match: match },
    { $addFields: { upvoteCount: { $size: { $ifNull: ['$upvotes', []] } } } },
    {
      $facet: {
        data: [
          { $sort: sortStage },
          { $skip: (page - 1) * limit },
          { $limit: limit },
          {
            $lookup: {
              from: 'users',
              localField: 'createdBy',
              foreignField: '_id',
              as: 'createdBy',
              pipeline: [{ $project: { name: 1, avatar: 1, role: 1, department: 1 } }],
            },
          },
          { $unwind: '$createdBy' },
        ],
        totalCount: [{ $count: 'count' }],
      },
    },
  ];

  const [result] = await Report.aggregate(pipeline);
  const reports = result?.data ?? [];
  const total = result?.totalCount?.[0]?.count ?? 0;

  sendSuccess(res, {
    message: 'Reports retrieved',
    data: { reports },
    meta: { page, limit, total, pages: Math.ceil(total / limit) || 0 },
  });
});

// GET /api/reports/my
export const getMyReports = asyncHandler(async (req, res) => {
  const reports = await Report.find({ createdBy: req.user._id })
    .sort({ createdAt: -1 })
    .populate('createdBy', SAFE_CREATOR_FIELDS);
  sendSuccess(res, { message: 'Your reports', data: { reports } });
});

// GET /api/reports/:id
export const getReportById = asyncHandler(async (req, res) => {
  const report = await Report.findById(req.params.id).populate('createdBy', SAFE_CREATOR_FIELDS);
  if (!report) throw new ApiError(404, 'Report not found.');
  sendSuccess(res, { message: 'Report details', data: { report } });
});

// PATCH /api/reports/:id — creator only, only while editable
export const updateReport = asyncHandler(async (req, res) => {
  const report = await Report.findById(req.params.id);
  if (!report) throw new ApiError(404, 'Report not found.');

  if (String(report.createdBy) !== String(req.user._id)) {
    throw new ApiError(403, 'Only the report creator can edit this report.');
  }
  if (!EDITABLE_STATUSES.has(report.status)) {
    throw new ApiError(409, `Reports can only be edited while Submitted or Under Review (current: ${report.status}).`);
  }

  const allowed = ['title', 'description', 'category', 'location', 'imageUrl'];
  for (const key of allowed) {
    if (req.body[key] !== undefined) report[key] = req.body[key];
  }

  await report.save();
  await report.populate('createdBy', SAFE_CREATOR_FIELDS);
  sendSuccess(res, { message: 'Report updated', data: { report } });
});

// PATCH /api/reports/:id/status — moderator only
export const updateReportStatus = asyncHandler(async (req, res) => {
  const { status, moderatorNotes } = req.body;

  const report = await Report.findById(req.params.id);
  if (!report) throw new ApiError(404, 'Report not found.');

  if (!REPORT_STATUSES.includes(status)) {
    throw new ApiError(400, `Status must be one of: ${REPORT_STATUSES.join(', ')}`);
  }

  const allowedNext = ALLOWED_STATUS_TRANSITIONS[report.status] || [];
  if (status !== report.status && !allowedNext.includes(status)) {
    throw new ApiError(409, `Cannot transition report from "${report.status}" to "${status}".`);
  }

  report.status = status;
  if (moderatorNotes !== undefined) report.moderatorNotes = moderatorNotes;
  if (status === 'Resolved') {
    report.resolvedAt = new Date();
  } else {
    report.resolvedAt = null;
  }

  await report.save();

  if (status === 'Resolved') {
    await logActivity({
      userId: report.createdBy,
      type: 'report_resolved',
      description: `Your report "${report.title}" was marked Resolved`,
      relatedEntity: { kind: 'Report', item: report._id },
      dedupeKey: buildDedupeKey('report_resolved', report._id),
    });
    await evaluateAchievements(report.createdBy);
  }

  await report.populate('createdBy', SAFE_CREATOR_FIELDS);
  sendSuccess(res, { message: 'Report status updated', data: { report } });
});

// DELETE /api/reports/:id
export const deleteReport = asyncHandler(async (req, res) => {
  const report = await Report.findById(req.params.id);
  if (!report) throw new ApiError(404, 'Report not found.');

  const isOwner = String(report.createdBy) === String(req.user._id);
  const isModerator = req.user.role === 'moderator';

  if (isModerator) {
    await report.deleteOne();
    return sendSuccess(res, { message: 'Report deleted by moderator' });
  }

  if (!isOwner) {
    throw new ApiError(403, 'You do not have permission to delete this report.');
  }
  if (report.status !== 'Submitted') {
    throw new ApiError(409, 'This report has already entered active processing and can no longer be deleted by its creator.');
  }

  await report.deleteOne();
  sendSuccess(res, { message: 'Report deleted' });
});

// POST /api/reports/:id/upvote — toggle
export const toggleUpvote = asyncHandler(async (req, res) => {
  const report = await Report.findById(req.params.id);
  if (!report) throw new ApiError(404, 'Report not found.');

  const userId = String(req.user._id);
  const idx = report.upvotes.findIndex((u) => String(u) === userId);

  let upvoted;
  if (idx === -1) {
    report.upvotes.push(req.user._id);
    upvoted = true;
  } else {
    report.upvotes.splice(idx, 1);
    upvoted = false;
  }

  await report.save();
  sendSuccess(res, {
    message: upvoted ? 'Report upvoted' : 'Upvote removed',
    data: { upvoted, upvoteCount: report.upvotes.length },
  });
});

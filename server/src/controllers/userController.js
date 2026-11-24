import asyncHandler from 'express-async-handler';
import User from '../models/User.js';
import Activity from '../models/Activity.js';
import { sendSuccess, ApiError } from '../utils/apiResponse.js';

// GET /api/users/:id — public profile only
export const getPublicProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'User not found.');
  sendSuccess(res, { message: 'Public profile', data: { user: user.toPublicObject() } });
});

// GET /api/users/me
export const getMyProfile = asyncHandler(async (req, res) => {
  sendSuccess(res, { message: 'Your profile', data: { user: req.user.toSafeObject() } });
});

// PATCH /api/users/me — only name, department, avatar are editable.
// Mass-assignment protection: role, email, password and ecoPoints are
// never read from this body, no matter what the client sends.
export const updateMyProfile = asyncHandler(async (req, res) => {
  const allowed = ['name', 'department', 'avatar'];
  const updates = {};
  for (const key of allowed) {
    if (req.body[key] !== undefined) updates[key] = req.body[key];
  }

  const user = await User.findByIdAndUpdate(req.user._id, updates, {
    new: true,
    runValidators: true,
  });

  sendSuccess(res, { message: 'Profile updated', data: { user: user.toSafeObject() } });
});

// GET /api/users/me/activity
export const getMyActivity = asyncHandler(async (req, res) => {
  const limit = Math.min(parseInt(req.query.limit, 10) || 20, 100);
  const activity = await Activity.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(limit);
  sendSuccess(res, { message: 'Recent activity', data: { activity } });
});

// GET /api/users/me/achievements
export const getMyAchievements = asyncHandler(async (req, res) => {
  sendSuccess(res, { message: 'Achievements', data: { achievements: req.user.achievements } });
});

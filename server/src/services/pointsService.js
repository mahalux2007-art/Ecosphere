import mongoose from 'mongoose';
import User from '../models/User.js';
import Activity from '../models/Activity.js';
import Report from '../models/Report.js';
import Initiative from '../models/Initiative.js';

/**
 * Single source of truth for how many eco-points each eligible activity
 * is worth. Changing a reward value only ever requires an edit here.
 */
export const POINT_RULES = Object.freeze({
  REPORT_SUBMITTED: 5,
  INITIATIVE_JOINED: 5,
  INITIATIVE_COMPLETED: 20,
  LISTING_REUSE_COMPLETED: 15,
});

const ACHIEVEMENT_DEFS = [
  {
    key: 'first_report',
    label: 'First Report',
    description: 'Submitted your first environmental report',
    check: async (userId) => (await Report.countDocuments({ createdBy: userId })) >= 1,
  },
  {
    key: 'category_explorer',
    label: 'Category Explorer',
    description: 'Reported issues across 3+ categories',
    check: async (userId) => {
      const categories = await Report.distinct('category', { createdBy: userId });
      return categories.length >= 3;
    },
  },
  {
    key: 'problem_solver',
    label: 'Problem Solver',
    description: 'Had 5 of your reports marked Resolved',
    check: async (userId) => (await Report.countDocuments({ createdBy: userId, status: 'Resolved' })) >= 5,
  },
  {
    key: 'community_builder',
    label: 'Community Builder',
    description: 'Joined 5 community initiatives',
    check: async (userId) => (await Initiative.countDocuments({ participants: userId })) >= 5,
  },
];

/**
 * Awards points for exactly one occurrence of an eligible activity.
 * Idempotency is enforced at the database level: `dedupeKey` is unique
 * per user, so a retried request, a double-click, or a race between two
 * concurrent requests can insert the Activity record at most once. Only
 * the request that successfully inserts the record also increments the
 * user's ecoPoints — every other caller is a safe no-op.
 *
 * @returns {Promise<{awarded: boolean, points: number}>}
 */
export async function awardPoints({ userId, type, points, description, relatedEntity = null, dedupeKey }) {
  try {
    await Activity.create({
      user: userId,
      type,
      description,
      pointsAwarded: points,
      relatedEntity: relatedEntity || undefined,
      dedupeKey,
    });
  } catch (err) {
    if (err.code === 11000) {
      // Already awarded for this exact activity — not an error, just a no-op.
      return { awarded: false, points: 0 };
    }
    throw err;
  }

  if (points > 0) {
    await User.updateOne({ _id: userId }, { $inc: { ecoPoints: points } });
  }

  return { awarded: true, points };
}

/**
 * Logs a non-point activity (e.g. a status change notification) to the
 * feed without touching ecoPoints. Still deduplicated by dedupeKey.
 */
export async function logActivity({ userId, type, description, relatedEntity = null, dedupeKey }) {
  return awardPoints({ userId, type, points: 0, description, relatedEntity, dedupeKey });
}

/**
 * Re-evaluates milestone achievements for a user and appends any newly
 * earned ones. Safe to call after any event that might unlock one.
 */
export async function evaluateAchievements(userId) {
  const user = await User.findById(userId);
  if (!user) return [];

  const alreadyEarned = new Set(user.achievements.map((a) => a.key));
  const newlyEarned = [];

  for (const def of ACHIEVEMENT_DEFS) {
    if (alreadyEarned.has(def.key)) continue;
    // eslint-disable-next-line no-await-in-loop
    if (await def.check(userId)) {
      newlyEarned.push({ key: def.key, label: def.label, description: def.description, earnedAt: new Date() });
    }
  }

  if (newlyEarned.length > 0) {
    user.achievements.push(...newlyEarned);
    await user.save();

    await Promise.all(
      newlyEarned.map((a) =>
        logActivity({
          userId,
          type: 'achievement_earned',
          description: `Earned the "${a.label}" achievement`,
          dedupeKey: `achievement_earned:${userId}:${a.key}`,
        })
      )
    );
  }

  return newlyEarned;
}

export function buildDedupeKey(...parts) {
  return parts.map(String).join(':');
}

export function isValidObjectId(id) {
  return mongoose.isValidObjectId(id);
}

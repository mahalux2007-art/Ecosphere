import mongoose from 'mongoose';

export const ACTIVITY_TYPES = [
  'report_submitted',
  'report_resolved',
  'initiative_joined',
  'initiative_completed',
  'listing_reuse_completed',
  'achievement_earned',
];

const activitySchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: ACTIVITY_TYPES,
      required: true,
    },
    description: {
      type: String,
      required: true,
      maxlength: 300,
    },
    pointsAwarded: {
      type: Number,
      default: 0,
      min: 0,
    },
    relatedEntity: {
      kind: { type: String, enum: ['Report', 'Listing', 'Initiative', null], default: null },
      item: { type: mongoose.Schema.Types.ObjectId, refPath: 'relatedEntity.kind', default: null },
    },
    // Uniquely identifies "this exact eligible activity for this exact user",
    // e.g. `report_submitted:<reportId>` or `initiative_joined:<userId>:<initiativeId>`.
    // A unique index on this stops the points service from ever double-awarding
    // points for the same event, even under concurrent requests.
    dedupeKey: {
      type: String,
      required: true,
    },
  },
  { timestamps: true }
);

activitySchema.index({ user: 1, dedupeKey: 1 }, { unique: true });
activitySchema.index({ createdAt: -1 });

export default mongoose.model('Activity', activitySchema);

import mongoose from 'mongoose';

export const INITIATIVE_STATUSES = ['Upcoming', 'Active', 'Completed'];

const initiativeSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      minlength: 3,
      maxlength: 140,
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      minlength: 10,
      maxlength: 2000,
    },
    category: {
      type: String,
      trim: true,
      maxlength: 60,
      default: 'General',
    },
    location: {
      type: String,
      required: [true, 'Location is required'],
      trim: true,
      maxlength: 160,
    },
    eventDate: {
      type: Date,
      required: [true, 'Event date is required'],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    participants: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
      default: [],
    },
    maxParticipants: {
      type: Number,
      min: 1,
      default: null,
    },
    status: {
      type: String,
      enum: INITIATIVE_STATUSES,
      default: 'Upcoming',
      index: true,
    },
  },
  { timestamps: true }
);

initiativeSchema.index({ eventDate: 1 });

initiativeSchema.virtual('participantCount').get(function participantCount() {
  return this.participants?.length ?? 0;
});

initiativeSchema.set('toJSON', { virtuals: true });
initiativeSchema.set('toObject', { virtuals: true });

export default mongoose.model('Initiative', initiativeSchema);

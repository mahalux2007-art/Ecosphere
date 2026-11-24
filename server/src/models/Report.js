import mongoose from 'mongoose';

export const REPORT_CATEGORIES = ['Water', 'Waste', 'Energy', 'Other'];
export const REPORT_STATUSES = ['Submitted', 'Under Review', 'In Progress', 'Resolved'];

const aiClassificationSchema = new mongoose.Schema(
  {
    suggestedCategory: { type: String, enum: REPORT_CATEGORIES },
    confidence: { type: Number, min: 0, max: 1 },
    explanation: { type: String },
    classifiedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const reportSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      minlength: 5,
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
      enum: REPORT_CATEGORIES,
      required: [true, 'Category is required'],
    },
    location: {
      type: String,
      required: [true, 'Location is required'],
      trim: true,
      maxlength: 160,
    },
    imageUrl: {
      type: String,
      default: null,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: REPORT_STATUSES,
      default: 'Submitted',
      index: true,
    },
    upvotes: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
      default: [],
    },
    aiClassification: {
      type: aiClassificationSchema,
      default: null,
    },
    moderatorNotes: {
      type: String,
      maxlength: 1000,
      default: '',
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

reportSchema.index({ title: 'text', description: 'text' });
reportSchema.index({ createdAt: -1 });

reportSchema.virtual('upvoteCount').get(function upvoteCount() {
  return this.upvotes?.length ?? 0;
});

reportSchema.set('toJSON', { virtuals: true });
reportSchema.set('toObject', { virtuals: true });

export default mongoose.model('Report', reportSchema);

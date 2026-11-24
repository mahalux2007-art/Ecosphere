import mongoose from 'mongoose';

export const LISTING_CATEGORIES = ['Books', 'Electronics', 'Stationery', 'Clothing', 'Other'];
export const LISTING_CONDITIONS = ['New', 'Like New', 'Good', 'Fair'];
export const LISTING_TYPES = ['Free', 'Exchange'];
export const LISTING_STATUSES = ['Available', 'Reserved', 'Completed'];

const listingSchema = new mongoose.Schema(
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
      enum: LISTING_CATEGORIES,
      required: [true, 'Category is required'],
    },
    condition: {
      type: String,
      enum: LISTING_CONDITIONS,
      required: [true, 'Condition is required'],
    },
    listingType: {
      type: String,
      enum: LISTING_TYPES,
      required: [true, 'Listing type is required'],
    },
    imageUrl: {
      type: String,
      default: null,
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: LISTING_STATUSES,
      default: 'Available',
      index: true,
    },
    interestedUsers: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
      default: [],
    },
  },
  { timestamps: true }
);

listingSchema.index({ title: 'text', description: 'text' });
listingSchema.index({ createdAt: -1 });

export default mongoose.model('Listing', listingSchema);

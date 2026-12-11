import mongoose from 'mongoose';

export const DELIVERY_STATUSES = [
  'AwaitingVolunteer',
  'Assigned',
  'Collected',
  'Delivered',
  'Completed',
  'Cancelled',
];

const deliverySchema = new mongoose.Schema(
  {
    donation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Donation',
      required: true,
      unique: true,
    },
    request: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'DonationRequest',
      required: true,
    },
    donor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    ngo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    volunteer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    status: {
      type: String,
      enum: DELIVERY_STATUSES,
      default: 'AwaitingVolunteer',
      index: true,
    },
    assignedAt: {
      type: Date,
      default: null,
    },
    collectedAt: {
      type: Date,
      default: null,
    },
    deliveredAt: {
      type: Date,
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
    },
    cancelledAt: {
      type: Date,
      default: null,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

deliverySchema.index({ status: 1, volunteer: 1 });
deliverySchema.index({ ngo: 1, status: 1 });
deliverySchema.index({ volunteer: 1, createdAt: -1 });

export const Delivery = mongoose.model('Delivery', deliverySchema);

import mongoose from 'mongoose';

export const NOTIFICATION_TYPES = [
  'NEW_REQUEST',
  'REQUEST_APPROVED',
  'REQUEST_REJECTED',
  'PICKUP_ASSIGNED',
  'FOOD_COLLECTED',
  'FOOD_DELIVERED',
  'DELIVERY_COMPLETED',
  'DONATION_CANCELLED',
  'DEADLINE_REACHED',
];

const notificationSchema = new mongoose.Schema(
  {
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: NOTIFICATION_TYPES,
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 140,
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 400,
    },
    relatedDonation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Donation',
      default: null,
    },
    isRead: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

notificationSchema.index({ recipient: 1, isRead: 1, createdAt: -1 });

export const Notification = mongoose.model('Notification', notificationSchema);

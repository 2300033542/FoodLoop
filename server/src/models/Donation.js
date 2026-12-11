import mongoose from 'mongoose';

export const FOOD_CATEGORIES = [
  'cooked_meals',
  'fresh_produce',
  'bakery',
  'packaged_food',
  'dairy',
  'beverages',
  'other',
];

export const QUANTITY_UNITS = ['kg', 'portions', 'boxes', 'liters', 'packs'];

export const STORAGE_TYPES = ['room_temp', 'refrigerated', 'frozen', 'hot_hold'];

export const ALLERGEN_STATUSES = ['known', 'none_declared', 'unknown'];

export const DONATION_STATUSES = [
  'Available',
  'Reserved',
  'Assigned',
  'Collected',
  'Delivered',
  'Completed',
  'Cancelled',
  'Expired',
];

const reportSchema = new mongoose.Schema(
  {
    reportedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    reason: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    details: {
      type: String,
      trim: true,
      maxlength: 600,
      default: '',
    },
    status: {
      type: String,
      enum: ['Open', 'Reviewed', 'Dismissed'],
      default: 'Open',
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const donationSchema = new mongoose.Schema(
  {
    donor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    foodName: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 140,
    },
    category: {
      type: String,
      enum: FOOD_CATEGORIES,
      required: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000,
    },
    quantity: {
      type: Number,
      required: true,
      min: 0.1,
    },
    quantityUnit: {
      type: String,
      enum: QUANTITY_UNITS,
      required: true,
    },
    preparationTime: {
      type: Date,
      required: true,
    },
    collectionDeadline: {
      type: Date,
      required: true,
    },
    pickupArea: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    pickupAddress: {
      type: String,
      required: true,
      trim: true,
      maxlength: 280,
    },
    pickupInstructions: {
      type: String,
      trim: true,
      maxlength: 400,
      default: '',
    },
    coordinates: {
      lat: { type: Number, min: -90, max: 90 },
      lng: { type: Number, min: -180, max: 180 },
    },
    storageInfo: {
      type: String,
      enum: STORAGE_TYPES,
      required: true,
    },
    allergenStatus: {
      type: String,
      enum: ALLERGEN_STATUSES,
      required: true,
      default: 'unknown',
    },
    allergens: {
      type: [String],
      default: [],
    },
    contactName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    contactPhone: {
      type: String,
      required: true,
      trim: true,
      maxlength: 30,
    },
    imageUrl: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    safetyDeclarationAccepted: {
      type: Boolean,
      required: true,
      validate: {
        validator: (val) => val === true,
        message: 'Donor safety declaration must be accepted.',
      },
    },
    status: {
      type: String,
      enum: DONATION_STATUSES,
      default: 'Available',
      index: true,
    },
    reservedForNgo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    approvedRequest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'DonationRequest',
      default: null,
    },
    assignedVolunteer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    cancelledReason: {
      type: String,
      trim: true,
      maxlength: 300,
      default: '',
    },
    cancelledAt: {
      type: Date,
      default: null,
    },
    reports: {
      type: [reportSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

donationSchema.index({ status: 1, collectionDeadline: 1 });
donationSchema.index({ category: 1, status: 1 });
donationSchema.index({ donor: 1, createdAt: -1 });
donationSchema.index({ foodName: 'text', pickupArea: 'text', description: 'text' });

export const Donation = mongoose.model('Donation', donationSchema);

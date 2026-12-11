import { Donation } from '../models/Donation.js';
import { DonationRequest } from '../models/DonationRequest.js';
import { Delivery } from '../models/Delivery.js';
import { AppError } from '../utils/AppError.js';
import { canTransitionDonationStatus, isTerminalDonationStatus } from '../utils/donationStateMachine.js';
import { syncExpiredDonations } from './expiryService.js';
import { createNotification } from './notificationService.js';
import { logActivity } from './activityService.js';

export function canViewPrivatePickupDetails(donation, viewer) {
  if (!viewer) return false;
  if (viewer.role === 'admin') return true;
  const viewerId = viewer._id.toString();
  const donorId = donation.donor?._id ? donation.donor._id.toString() : donation.donor?.toString();
  if (donorId === viewerId) return true;

  const reservedNgoId = donation.reservedForNgo?._id
    ? donation.reservedForNgo._id.toString()
    : donation.reservedForNgo?.toString();
  if (reservedNgoId && reservedNgoId === viewerId) return true;

  const volunteerId = donation.assignedVolunteer?._id
    ? donation.assignedVolunteer._id.toString()
    : donation.assignedVolunteer?.toString();
  if (volunteerId && volunteerId === viewerId) return true;

  return false;
}

export function serializeDonationForViewer(donationDoc, viewer = null) {
  const obj = typeof donationDoc.toObject === 'function' ? donationDoc.toObject() : { ...donationDoc };
  const includePrivate = canViewPrivatePickupDetails(obj, viewer);

  return {
    id: obj._id,
    donor: obj.donor && obj.donor._id
      ? {
          id: obj.donor._id,
          name: obj.donor.name,
          organizationName: obj.donor.organizationName,
          city: obj.donor.city,
        }
      : obj.donor,
    foodName: obj.foodName,
    category: obj.category,
    description: obj.description,
    quantity: obj.quantity,
    quantityUnit: obj.quantityUnit,
    preparationTime: obj.preparationTime,
    collectionDeadline: obj.collectionDeadline,
    pickupArea: obj.pickupArea,
    pickupAddress: includePrivate ? obj.pickupAddress : null,
    pickupInstructions: includePrivate ? obj.pickupInstructions : null,
    coordinates: obj.coordinates || null,
    storageInfo: obj.storageInfo,
    allergenStatus: obj.allergenStatus,
    allergens: obj.allergens || [],
    contactName: includePrivate ? obj.contactName : null,
    contactPhone: includePrivate ? obj.contactPhone : null,
    imageUrl: obj.imageUrl || '',
    safetyDeclarationAccepted: obj.safetyDeclarationAccepted,
    safetyDisclaimer:
      'Donor-declared information only. FoodLoop does not inspect or certify food safety. Recipients must inspect food prior to consumption.',
    status: obj.status,
    reservedForNgo: obj.reservedForNgo && obj.reservedForNgo._id
      ? {
          id: obj.reservedForNgo._id,
          name: obj.reservedForNgo.name,
          organizationName: obj.reservedForNgo.organizationName,
        }
      : obj.reservedForNgo,
    assignedVolunteer: obj.assignedVolunteer && obj.assignedVolunteer._id
      ? {
          id: obj.assignedVolunteer._id,
          name: obj.assignedVolunteer.name,
        }
      : obj.assignedVolunteer,
    cancelledReason: obj.cancelledReason || '',
    cancelledAt: obj.cancelledAt || null,
    canViewPrivateDetails: includePrivate,
    reportCount: Array.isArray(obj.reports) ? obj.reports.length : 0,
    reports: viewer?.role === 'admin' ? obj.reports : undefined,
    createdAt: obj.createdAt,
    updatedAt: obj.updatedAt,
  };
}

export async function createDonation(donorUser, payload) {
  const donation = await Donation.create({
    ...payload,
    donor: donorUser._id,
    status: 'Available',
  });

  await logActivity({
    actor: donorUser._id,
    actorRole: donorUser.role,
    action: 'DONATION_CREATED',
    entityType: 'Donation',
    entityId: donation._id,
    metadata: { foodName: donation.foodName, quantity: donation.quantity, unit: donation.quantityUnit },
  });

  return serializeDonationForViewer(donation, donorUser);
}

export async function listDonations(query, viewer = null) {
  await syncExpiredDonations();

  const { search, category, availability, sortBy, page, limit } = query;
  const filter = {};

  if (category && category !== 'all') {
    filter.category = category;
  }

  const now = new Date();
  if (availability === 'available') {
    filter.status = 'Available';
    filter.collectionDeadline = { $gt: now };
  } else if (availability === 'expired') {
    filter.status = 'Expired';
  } else if (availability === 'reserved') {
    filter.status = { $in: ['Reserved', 'Assigned', 'Collected', 'Delivered'] };
  } else if (availability === 'completed') {
    filter.status = 'Completed';
  }

  if (search) {
    const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ foodName: regex }, { pickupArea: regex }, { description: regex }];
  }

  let sortOption = { collectionDeadline: 1 };
  if (sortBy === 'newest') {
    sortOption = { createdAt: -1 };
  } else if (sortBy === 'oldest') {
    sortOption = { createdAt: 1 };
  }

  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    Donation.find(filter)
      .populate('donor', 'name organizationName city')
      .populate('reservedForNgo', 'name organizationName')
      .populate('assignedVolunteer', 'name')
      .sort(sortOption)
      .skip(skip)
      .limit(limit),
    Donation.countDocuments(filter),
  ]);

  return {
    items: items.map((doc) => serializeDonationForViewer(doc, viewer)),
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function listMyDonations(donorUser) {
  await syncExpiredDonations();
  const items = await Donation.find({ donor: donorUser._id })
    .populate('donor', 'name organizationName city')
    .populate('reservedForNgo', 'name organizationName')
    .populate('assignedVolunteer', 'name')
    .sort({ createdAt: -1 });
  return items.map((doc) => serializeDonationForViewer(doc, donorUser));
}

export async function getDonationById(donationId, viewer = null) {
  await syncExpiredDonations();
  const donation = await Donation.findById(donationId)
    .populate('donor', 'name organizationName city')
    .populate('reservedForNgo', 'name organizationName')
    .populate('assignedVolunteer', 'name');

  if (!donation) {
    throw new AppError('Donation not found.', 404, 'DONATION_NOT_FOUND');
  }

  return serializeDonationForViewer(donation, viewer);
}

export async function updateDonation(donationId, donorUser, payload) {
  await syncExpiredDonations();
  const donation = await Donation.findById(donationId);
  if (!donation) {
    throw new AppError('Donation not found.', 404, 'DONATION_NOT_FOUND');
  }

  const isOwner = donation.donor.toString() === donorUser._id.toString();
  if (!isOwner && donorUser.role !== 'admin') {
    throw new AppError('You are not authorized to edit this donation.', 403, 'FORBIDDEN');
  }

  if (donation.status !== 'Available') {
    throw new AppError(
      `Only Available donations can be edited. Current status is ${donation.status}.`,
      400,
      'INVALID_STATUS_FOR_EDIT'
    );
  }

  const nextPrep = payload.preparationTime || donation.preparationTime;
  const nextDeadline = payload.collectionDeadline || donation.collectionDeadline;
  if (new Date(nextDeadline) <= new Date(nextPrep)) {
    throw new AppError(
      'Collection deadline must be after preparation time.',
      400,
      'VALIDATION_ERROR'
    );
  }

  Object.assign(donation, payload);
  await donation.save();

  await logActivity({
    actor: donorUser._id,
    actorRole: donorUser.role,
    action: 'DONATION_UPDATED',
    entityType: 'Donation',
    entityId: donation._id,
  });

  return serializeDonationForViewer(donation, donorUser);
}

export async function cancelDonation(donationId, actorUser, reason) {
  await syncExpiredDonations();
  const donation = await Donation.findById(donationId);
  if (!donation) {
    throw new AppError('Donation not found.', 404, 'DONATION_NOT_FOUND');
  }

  const isOwner = donation.donor.toString() === actorUser._id.toString();
  if (!isOwner && actorUser.role !== 'admin') {
    throw new AppError('You are not authorized to cancel this donation.', 403, 'FORBIDDEN');
  }

  if (isTerminalDonationStatus(donation.status) || !canTransitionDonationStatus(donation.status, 'Cancelled')) {
    throw new AppError(
      `Donation in status ${donation.status} cannot be cancelled.`,
      400,
      'INVALID_STATUS_TRANSITION'
    );
  }

  donation.status = 'Cancelled';
  donation.cancelledReason = reason;
  donation.cancelledAt = new Date();
  await donation.save();

  await DonationRequest.updateMany(
    { donation: donation._id, status: { $in: ['Pending', 'Approved'] } },
    {
      $set: {
        status: 'Cancelled',
        reviewedAt: new Date(),
        rejectionReason: `Donation cancelled: ${reason}`,
      },
    }
  );

  await Delivery.updateMany(
    { donation: donation._id, status: { $in: ['AwaitingVolunteer', 'Assigned'] } },
    {
      $set: {
        status: 'Cancelled',
        cancelledAt: new Date(),
        notes: `Donation cancelled: ${reason}`,
      },
    }
  );

  if (donation.reservedForNgo) {
    await createNotification({
      recipient: donation.reservedForNgo,
      type: 'DONATION_CANCELLED',
      title: 'Donation cancelled',
      message: `Donation "${donation.foodName}" was cancelled. Reason: ${reason}`,
      relatedDonation: donation._id,
    });
  }

  if (donation.assignedVolunteer) {
    await createNotification({
      recipient: donation.assignedVolunteer,
      type: 'DONATION_CANCELLED',
      title: 'Assigned pickup cancelled',
      message: `Pickup for "${donation.foodName}" was cancelled. Reason: ${reason}`,
      relatedDonation: donation._id,
    });
  }

  await logActivity({
    actor: actorUser._id,
    actorRole: actorUser.role,
    action: 'DONATION_CANCELLED',
    entityType: 'Donation',
    entityId: donation._id,
    metadata: { reason },
  });

  return serializeDonationForViewer(donation, actorUser);
}

export async function reportDonation(donationId, reporterUser, { reason, details }) {
  const donation = await Donation.findById(donationId);
  if (!donation) {
    throw new AppError('Donation not found.', 404, 'DONATION_NOT_FOUND');
  }

  donation.reports.push({
    reportedBy: reporterUser._id,
    reason,
    details,
    status: 'Open',
  });
  await donation.save();

  await logActivity({
    actor: reporterUser._id,
    actorRole: reporterUser.role,
    action: 'DONATION_REPORTED',
    entityType: 'Donation',
    entityId: donation._id,
    metadata: { reason },
  });

  return { message: 'Listing report submitted for administrator review.' };
}

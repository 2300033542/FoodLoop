import { Donation } from '../models/Donation.js';
import { DonationRequest } from '../models/DonationRequest.js';
import { Delivery } from '../models/Delivery.js';
import { AppError } from '../utils/AppError.js';
import { syncExpiredDonations } from './expiryService.js';
import { createNotification } from './notificationService.js';
import { logActivity } from './activityService.js';

export async function createDonationRequest(donationId, ngoUser, { requestedQuantity, message }) {
  await syncExpiredDonations();

  const donation = await Donation.findById(donationId);
  if (!donation) {
    throw new AppError('Donation not found.', 404, 'DONATION_NOT_FOUND');
  }

  if (donation.status !== 'Available') {
    throw new AppError(
      `This donation is currently ${donation.status} and cannot accept new requests.`,
      400,
      'DONATION_UNAVAILABLE'
    );
  }

  if (new Date(donation.collectionDeadline) <= new Date()) {
    throw new AppError(
      'Cannot request a donation past its collection deadline.',
      400,
      'DONATION_EXPIRED'
    );
  }

  if (requestedQuantity > donation.quantity) {
    throw new AppError(
      `Requested quantity (${requestedQuantity}) exceeds available quantity (${donation.quantity}).`,
      400,
      'QUANTITY_EXCEEDED'
    );
  }

  const existingActive = await DonationRequest.findOne({
    donation: donation._id,
    ngo: ngoUser._id,
    status: { $in: ['Pending', 'Approved'] },
  });

  if (existingActive) {
    throw new AppError(
      'Your organization already has an active request for this donation.',
      409,
      'DUPLICATE_REQUEST'
    );
  }

  const requestDoc = await DonationRequest.create({
    donation: donation._id,
    ngo: ngoUser._id,
    requestedQuantity,
    message,
    status: 'Pending',
  });

  await createNotification({
    recipient: donation.donor,
    type: 'NEW_REQUEST',
    title: 'New food donation request',
    message: `${ngoUser.organizationName || ngoUser.name} requested "${donation.foodName}".`,
    relatedDonation: donation._id,
  });

  await logActivity({
    actor: ngoUser._id,
    actorRole: ngoUser.role,
    action: 'REQUEST_CREATED',
    entityType: 'DonationRequest',
    entityId: requestDoc._id,
    metadata: { donationId: donation._id, requestedQuantity },
  });

  return requestDoc;
}

export async function listRequestsForUser(user) {
  await syncExpiredDonations();

  if (user.role === 'ngo') {
    return DonationRequest.find({ ngo: user._id })
      .populate('donation', 'foodName category quantity quantityUnit collectionDeadline pickupArea status donor')
      .populate('ngo', 'name organizationName email city')
      .sort({ createdAt: -1 });
  }

  if (user.role === 'donor') {
    const donorDonations = await Donation.find({ donor: user._id }).select('_id');
    const donationIds = donorDonations.map((d) => d._id);
    return DonationRequest.find({ donation: { $in: donationIds } })
      .populate('donation', 'foodName category quantity quantityUnit collectionDeadline pickupArea status')
      .populate('ngo', 'name organizationName email phone city')
      .sort({ createdAt: -1 });
  }

  if (user.role === 'admin') {
    return DonationRequest.find({})
      .populate('donation', 'foodName category quantity quantityUnit collectionDeadline pickupArea status donor')
      .populate('ngo', 'name organizationName email city')
      .sort({ createdAt: -1 });
  }

  throw new AppError('Volunteers do not manage NGO requests directly.', 403, 'FORBIDDEN');
}

export async function approveRequest(requestId, donorUser) {
  await syncExpiredDonations();

  const requestDoc = await DonationRequest.findById(requestId);
  if (!requestDoc) {
    throw new AppError('Donation request not found.', 404, 'REQUEST_NOT_FOUND');
  }

  const donation = await Donation.findById(requestDoc.donation);
  if (!donation) {
    throw new AppError('Associated donation not found.', 404, 'DONATION_NOT_FOUND');
  }

  if (donation.donor.toString() !== donorUser._id.toString() && donorUser.role !== 'admin') {
    throw new AppError('Only the listing donor can approve this request.', 403, 'FORBIDDEN');
  }

  if (requestDoc.status !== 'Pending') {
    throw new AppError(
      `Request cannot be approved from status ${requestDoc.status}.`,
      409,
      'REQUEST_NOT_PENDING'
    );
  }

  const now = new Date();
  // Atomic reservation: guarantees only ONE request can claim an Available, non-expired donation
  const reservedDonation = await Donation.findOneAndUpdate(
    {
      _id: donation._id,
      status: 'Available',
      collectionDeadline: { $gt: now },
    },
    {
      $set: {
        status: 'Reserved',
        reservedForNgo: requestDoc.ngo,
        approvedRequest: requestDoc._id,
      },
    },
    { new: true }
  );

  if (!reservedDonation) {
    throw new AppError(
      'Donation is no longer available or its collection deadline has passed.',
      409,
      'DONATION_ALREADY_RESERVED'
    );
  }

  requestDoc.status = 'Approved';
  requestDoc.reviewedBy = donorUser._id;
  requestDoc.reviewedAt = now;
  await requestDoc.save();

  const competingRequests = await DonationRequest.find({
    donation: donation._id,
    _id: { $ne: requestDoc._id },
    status: 'Pending',
  });

  if (competingRequests.length > 0) {
    await DonationRequest.updateMany(
      {
        donation: donation._id,
        _id: { $ne: requestDoc._id },
        status: 'Pending',
      },
      {
        $set: {
          status: 'Rejected',
          reviewedBy: donorUser._id,
          reviewedAt: now,
          rejectionReason: 'Another NGO request was approved for this donation.',
        },
      }
    );

    for (const comp of competingRequests) {
      await createNotification({
        recipient: comp.ngo,
        type: 'REQUEST_REJECTED',
        title: 'Donation request not selected',
        message: `Another NGO was approved for "${donation.foodName}".`,
        relatedDonation: donation._id,
      });
    }
  }

  const delivery = await Delivery.create({
    donation: donation._id,
    request: requestDoc._id,
    donor: donation.donor,
    ngo: requestDoc.ngo,
    status: 'AwaitingVolunteer',
  });

  await createNotification({
    recipient: requestDoc.ngo,
    type: 'REQUEST_APPROVED',
    title: 'Food donation request approved',
    message: `Your request for "${donation.foodName}" was approved. Pickup details are now available.`,
    relatedDonation: donation._id,
  });

  await logActivity({
    actor: donorUser._id,
    actorRole: donorUser.role,
    action: 'REQUEST_APPROVED',
    entityType: 'DonationRequest',
    entityId: requestDoc._id,
    metadata: { donationId: donation._id, deliveryId: delivery._id },
  });

  return { request: requestDoc, donation: reservedDonation, delivery };
}

export async function rejectRequest(requestId, donorUser, rejectionReason = '') {
  const requestDoc = await DonationRequest.findById(requestId);
  if (!requestDoc) {
    throw new AppError('Donation request not found.', 404, 'REQUEST_NOT_FOUND');
  }

  const donation = await Donation.findById(requestDoc.donation);
  if (!donation) {
    throw new AppError('Associated donation not found.', 404, 'DONATION_NOT_FOUND');
  }

  if (donation.donor.toString() !== donorUser._id.toString() && donorUser.role !== 'admin') {
    throw new AppError('Only the listing donor can reject this request.', 403, 'FORBIDDEN');
  }

  if (requestDoc.status !== 'Pending') {
    throw new AppError(
      `Request cannot be rejected from status ${requestDoc.status}.`,
      400,
      'REQUEST_NOT_PENDING'
    );
  }

  requestDoc.status = 'Rejected';
  requestDoc.reviewedBy = donorUser._id;
  requestDoc.reviewedAt = new Date();
  requestDoc.rejectionReason = rejectionReason || 'Declined by donor.';
  await requestDoc.save();

  await createNotification({
    recipient: requestDoc.ngo,
    type: 'REQUEST_REJECTED',
    title: 'Food donation request declined',
    message: `Your request for "${donation.foodName}" was declined.${rejectionReason ? ` Reason: ${rejectionReason}` : ''}`,
    relatedDonation: donation._id,
  });

  await logActivity({
    actor: donorUser._id,
    actorRole: donorUser.role,
    action: 'REQUEST_REJECTED',
    entityType: 'DonationRequest',
    entityId: requestDoc._id,
    metadata: { donationId: donation._id, rejectionReason },
  });

  return requestDoc;
}

import { Delivery } from '../models/Delivery.js';
import { Donation } from '../models/Donation.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { canTransitionDonationStatus } from '../utils/donationStateMachine.js';
import { syncExpiredDonations } from './expiryService.js';
import { createNotification } from './notificationService.js';
import { logActivity } from './activityService.js';

function serializeDelivery(deliveryDoc, viewer) {
  const obj = typeof deliveryDoc.toObject === 'function' ? deliveryDoc.toObject() : { ...deliveryDoc };
  const viewerId = viewer._id.toString();
  const assignedVolId = obj.volunteer?._id ? obj.volunteer._id.toString() : obj.volunteer?.toString();
  const isAssignedVolunteer = assignedVolId && assignedVolId === viewerId;
  const isDonor = (obj.donor?._id ? obj.donor._id.toString() : obj.donor?.toString()) === viewerId;
  const isNgo = (obj.ngo?._id ? obj.ngo._id.toString() : obj.ngo?.toString()) === viewerId;
  const isAdmin = viewer.role === 'admin';

  // Exact address & donor phone revealed only after volunteer is assigned or to donor/ngo/admin
  const canSeeExactPickup = isAdmin || isDonor || isNgo || isAssignedVolunteer;

  const donation = obj.donation && typeof obj.donation === 'object'
    ? {
        id: obj.donation._id,
        foodName: obj.donation.foodName,
        category: obj.donation.category,
        quantity: obj.donation.quantity,
        quantityUnit: obj.donation.quantityUnit,
        collectionDeadline: obj.donation.collectionDeadline,
        pickupArea: obj.donation.pickupArea,
        pickupAddress: canSeeExactPickup ? obj.donation.pickupAddress : null,
        pickupInstructions: canSeeExactPickup ? obj.donation.pickupInstructions : null,
        contactName: canSeeExactPickup ? obj.donation.contactName : null,
        contactPhone: canSeeExactPickup ? obj.donation.contactPhone : null,
        status: obj.donation.status,
        storageInfo: obj.donation.storageInfo,
      }
    : obj.donation;

  return {
    id: obj._id,
    donation,
    request: obj.request,
    donor: obj.donor,
    ngo: obj.ngo,
    volunteer: obj.volunteer,
    status: obj.status,
    assignedAt: obj.assignedAt,
    collectedAt: obj.collectedAt,
    deliveredAt: obj.deliveredAt,
    completedAt: obj.completedAt,
    cancelledAt: obj.cancelledAt,
    notes: obj.notes,
    canSeeExactPickup,
    createdAt: obj.createdAt,
    updatedAt: obj.updatedAt,
  };
}

export async function listDeliveries(viewer) {
  await syncExpiredDonations();

  let filter = {};
  if (viewer.role === 'volunteer') {
    filter = {
      $or: [
        { status: 'AwaitingVolunteer', volunteer: null },
        { volunteer: viewer._id },
      ],
    };
  } else if (viewer.role === 'ngo') {
    filter = { ngo: viewer._id };
  } else if (viewer.role === 'donor') {
    filter = { donor: viewer._id };
  }

  const deliveries = await Delivery.find(filter)
    .populate('donation')
    .populate('donor', 'name organizationName city')
    .populate('ngo', 'name organizationName phone address city')
    .populate('volunteer', 'name phone city')
    .sort({ createdAt: -1 });

  return deliveries.map((d) => serializeDelivery(d, viewer));
}

export async function acceptPickupAssignment(deliveryId, volunteerUser) {
  await syncExpiredDonations();

  const existing = await Delivery.findById(deliveryId).populate('donation');
  if (!existing) {
    throw new AppError('Pickup assignment not found.', 404, 'DELIVERY_NOT_FOUND');
  }

  if (!existing.donation || existing.donation.status !== 'Reserved') {
    throw new AppError(
      'This donation is not ready for volunteer assignment.',
      400,
      'INVALID_DONATION_STATUS'
    );
  }

  const now = new Date();
  if (new Date(existing.donation.collectionDeadline) <= now) {
    throw new AppError('Collection deadline has already passed.', 400, 'DONATION_EXPIRED');
  }

  // Atomic assignment prevents duplicate volunteer assignment
  const assignedDelivery = await Delivery.findOneAndUpdate(
    {
      _id: deliveryId,
      status: 'AwaitingVolunteer',
      volunteer: null,
    },
    {
      $set: {
        volunteer: volunteerUser._id,
        status: 'Assigned',
        assignedAt: now,
      },
    },
    { new: true }
  );

  if (!assignedDelivery) {
    throw new AppError(
      'This pickup has already been claimed by another volunteer.',
      409,
      'ALREADY_ASSIGNED'
    );
  }

  await Donation.findByIdAndUpdate(existing.donation._id, {
    $set: {
      status: 'Assigned',
      assignedVolunteer: volunteerUser._id,
    },
  });

  await Promise.all([
    createNotification({
      recipient: existing.donor,
      type: 'PICKUP_ASSIGNED',
      title: 'Volunteer assigned for pickup',
      message: `${volunteerUser.name} accepted the pickup for "${existing.donation.foodName}".`,
      relatedDonation: existing.donation._id,
    }),
    createNotification({
      recipient: existing.ngo,
      type: 'PICKUP_ASSIGNED',
      title: 'Volunteer assigned for pickup',
      message: `${volunteerUser.name} will collect "${existing.donation.foodName}" for your NGO.`,
      relatedDonation: existing.donation._id,
    }),
  ]);

  await logActivity({
    actor: volunteerUser._id,
    actorRole: volunteerUser.role,
    action: 'PICKUP_ASSIGNED',
    entityType: 'Delivery',
    entityId: assignedDelivery._id,
    metadata: { donationId: existing.donation._id },
  });

  const populated = await Delivery.findById(assignedDelivery._id)
    .populate('donation')
    .populate('donor', 'name organizationName city')
    .populate('ngo', 'name organizationName phone address city')
    .populate('volunteer', 'name phone city');

  return serializeDelivery(populated, volunteerUser);
}

export async function assignVolunteerByCoordinator(deliveryId, coordinatorUser, volunteerId) {
  await syncExpiredDonations();

  const delivery = await Delivery.findById(deliveryId).populate('donation');
  if (!delivery) {
    throw new AppError('Delivery record not found.', 404, 'DELIVERY_NOT_FOUND');
  }

  const isNgo = delivery.ngo.toString() === coordinatorUser._id.toString();
  const isDonor = delivery.donor.toString() === coordinatorUser._id.toString();
  if (!isNgo && !isDonor && coordinatorUser.role !== 'admin') {
    throw new AppError('Not authorized to assign a volunteer to this delivery.', 403, 'FORBIDDEN');
  }

  const volunteer = await User.findOne({ _id: volunteerId, role: 'volunteer', isActive: true });
  if (!volunteer) {
    throw new AppError('Active volunteer user not found.', 404, 'VOLUNTEER_NOT_FOUND');
  }

  const now = new Date();
  const updated = await Delivery.findOneAndUpdate(
    { _id: deliveryId, status: 'AwaitingVolunteer', volunteer: null },
    { $set: { volunteer: volunteer._id, status: 'Assigned', assignedAt: now } },
    { new: true }
  );

  if (!updated) {
    throw new AppError('Pickup has already been assigned or cancelled.', 409, 'ALREADY_ASSIGNED');
  }

  await Donation.findByIdAndUpdate(delivery.donation._id, {
    $set: { status: 'Assigned', assignedVolunteer: volunteer._id },
  });

  await createNotification({
    recipient: volunteer._id,
    type: 'PICKUP_ASSIGNED',
    title: 'New pickup assigned to you',
    message: `You have been assigned to pick up "${delivery.donation.foodName}".`,
    relatedDonation: delivery.donation._id,
  });

  await logActivity({
    actor: coordinatorUser._id,
    actorRole: coordinatorUser.role,
    action: 'VOLUNTEER_COORDINATOR_ASSIGNED',
    entityType: 'Delivery',
    entityId: updated._id,
    metadata: { volunteerId: volunteer._id },
  });

  const populated = await Delivery.findById(updated._id)
    .populate('donation')
    .populate('donor', 'name organizationName city')
    .populate('ngo', 'name organizationName phone address city')
    .populate('volunteer', 'name phone city');

  return serializeDelivery(populated, coordinatorUser);
}

export async function updateDeliveryStatusByVolunteer(deliveryId, volunteerUser, { status, notes }) {
  const delivery = await Delivery.findById(deliveryId).populate('donation');
  if (!delivery) {
    throw new AppError('Delivery record not found.', 404, 'DELIVERY_NOT_FOUND');
  }

  if (
    (!delivery.volunteer || delivery.volunteer.toString() !== volunteerUser._id.toString()) &&
    volunteerUser.role !== 'admin'
  ) {
    throw new AppError('Only the assigned volunteer can update delivery status.', 403, 'FORBIDDEN');
  }

  const donation = delivery.donation;
  if (!donation || !canTransitionDonationStatus(donation.status, status)) {
    throw new AppError(
      `Invalid status transition from ${donation?.status || delivery.status} to ${status}.`,
      400,
      'INVALID_STATUS_TRANSITION'
    );
  }

  if (status === 'Collected' && delivery.status !== 'Assigned') {
    throw new AppError('Delivery must be in Assigned state before marking Collected.', 400, 'INVALID_STATUS_TRANSITION');
  }
  if (status === 'Delivered' && delivery.status !== 'Collected') {
    throw new AppError('Delivery must be in Collected state before marking Delivered.', 400, 'INVALID_STATUS_TRANSITION');
  }

  const now = new Date();
  delivery.status = status;
  if (notes) delivery.notes = notes;
  if (status === 'Collected') delivery.collectedAt = now;
  if (status === 'Delivered') delivery.deliveredAt = now;
  await delivery.save();

  donation.status = status;
  await donation.save();

  const notifType = status === 'Collected' ? 'FOOD_COLLECTED' : 'FOOD_DELIVERED';
  const notifTitle = status === 'Collected' ? 'Food collected by volunteer' : 'Food delivered to NGO';
  const notifMsg =
    status === 'Collected'
      ? `"${donation.foodName}" has been collected and is in transit.`
      : `"${donation.foodName}" has arrived at the NGO. Please confirm delivery.`;

  await Promise.all([
    createNotification({
      recipient: delivery.donor,
      type: notifType,
      title: notifTitle,
      message: notifMsg,
      relatedDonation: donation._id,
    }),
    createNotification({
      recipient: delivery.ngo,
      type: notifType,
      title: notifTitle,
      message: notifMsg,
      relatedDonation: donation._id,
    }),
  ]);

  await logActivity({
    actor: volunteerUser._id,
    actorRole: volunteerUser.role,
    action: `DELIVERY_${status.toUpperCase()}`,
    entityType: 'Delivery',
    entityId: delivery._id,
    metadata: { donationId: donation._id },
  });

  const populated = await Delivery.findById(delivery._id)
    .populate('donation')
    .populate('donor', 'name organizationName city')
    .populate('ngo', 'name organizationName phone address city')
    .populate('volunteer', 'name phone city');

  return serializeDelivery(populated, volunteerUser);
}

export async function confirmDeliveryByNgo(deliveryId, ngoUser, notes = '') {
  const delivery = await Delivery.findById(deliveryId).populate('donation');
  if (!delivery) {
    throw new AppError('Delivery record not found.', 404, 'DELIVERY_NOT_FOUND');
  }

  if (delivery.ngo.toString() !== ngoUser._id.toString() && ngoUser.role !== 'admin') {
    throw new AppError('Only the receiving NGO can confirm delivery completion.', 403, 'FORBIDDEN');
  }

  const donation = delivery.donation;
  if (!donation || !canTransitionDonationStatus(donation.status, 'Completed') || delivery.status !== 'Delivered') {
    throw new AppError(
      'Delivery must be marked Delivered by the volunteer before NGO confirmation.',
      400,
      'INVALID_STATUS_TRANSITION'
    );
  }

  const now = new Date();
  delivery.status = 'Completed';
  delivery.completedAt = now;
  if (notes) delivery.notes = notes;
  await delivery.save();

  donation.status = 'Completed';
  await donation.save();

  await createNotification({
    recipient: delivery.donor,
    type: 'DELIVERY_COMPLETED',
    title: 'Donation delivery completed',
    message: `${ngoUser.organizationName || ngoUser.name} confirmed receipt of "${donation.foodName}".`,
    relatedDonation: donation._id,
  });

  if (delivery.volunteer) {
    await createNotification({
      recipient: delivery.volunteer,
      type: 'DELIVERY_COMPLETED',
      title: 'Delivery confirmed by NGO',
      message: `Your delivery for "${donation.foodName}" is now marked Completed.`,
      relatedDonation: donation._id,
    });
  }

  await logActivity({
    actor: ngoUser._id,
    actorRole: ngoUser.role,
    action: 'DELIVERY_COMPLETED',
    entityType: 'Delivery',
    entityId: delivery._id,
    metadata: { donationId: donation._id },
  });

  const populated = await Delivery.findById(delivery._id)
    .populate('donation')
    .populate('donor', 'name organizationName city')
    .populate('ngo', 'name organizationName phone address city')
    .populate('volunteer', 'name phone city');

  return serializeDelivery(populated, ngoUser);
}

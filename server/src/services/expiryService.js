import { Donation } from '../models/Donation.js';
import { DonationRequest } from '../models/DonationRequest.js';
import { Delivery } from '../models/Delivery.js';
import { createNotification } from './notificationService.js';
import { logActivity } from './activityService.js';

/**
 * Transitions Available or Reserved donations past their collectionDeadline to Expired.
 * Also cancels open pending requests and awaiting deliveries for those expired donations.
 */
export async function syncExpiredDonations() {
  const now = new Date();
  const expiredCandidates = await Donation.find({
    status: { $in: ['Available', 'Reserved'] },
    collectionDeadline: { $lte: now },
  });

  if (expiredCandidates.length === 0) {
    return 0;
  }

  let expiredCount = 0;

  for (const donation of expiredCandidates) {
    const updated = await Donation.findOneAndUpdate(
      {
        _id: donation._id,
        status: { $in: ['Available', 'Reserved'] },
        collectionDeadline: { $lte: now },
      },
      { $set: { status: 'Expired' } },
      { new: true }
    );

    if (!updated) continue;
    expiredCount += 1;

    await DonationRequest.updateMany(
      { donation: updated._id, status: 'Pending' },
      {
        $set: {
          status: 'Rejected',
          rejectionReason: 'Donation collection deadline reached before approval.',
          reviewedAt: now,
        },
      }
    );

    await Delivery.updateMany(
      { donation: updated._id, status: { $in: ['AwaitingVolunteer', 'Assigned'] } },
      {
        $set: {
          status: 'Cancelled',
          cancelledAt: now,
          notes: 'Cancelled automatically because collection deadline was reached.',
        },
      }
    );

    await createNotification({
      recipient: updated.donor,
      type: 'DEADLINE_REACHED',
      title: 'Donation deadline reached',
      message: `Your listing "${updated.foodName}" expired because its collection deadline passed.`,
      relatedDonation: updated._id,
    });

    if (updated.reservedForNgo) {
      await createNotification({
        recipient: updated.reservedForNgo,
        type: 'DEADLINE_REACHED',
        title: 'Reserved donation expired',
        message: `Reserved donation "${updated.foodName}" expired before collection.`,
        relatedDonation: updated._id,
      });
    }

    await logActivity({
      actorRole: 'system',
      action: 'DONATION_EXPIRED',
      entityType: 'Donation',
      entityId: updated._id,
      metadata: { foodName: updated.foodName, deadline: updated.collectionDeadline },
    });
  }

  return expiredCount;
}

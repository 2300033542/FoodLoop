import { Donation } from '../models/Donation.js';
import { DonationRequest } from '../models/DonationRequest.js';
import { Delivery } from '../models/Delivery.js';
import { syncExpiredDonations } from './expiryService.js';

export async function getPlatformAnalytics(viewer = null) {
  await syncExpiredDonations();

  const donationMatch = viewer?.role === 'donor' ? { donor: viewer._id } : {};

  const [
    statusCountsRaw,
    categoryCountsRaw,
    distributedByUnitRaw,
    trendRaw,
    pendingRequestsCount,
    completedPickupsCount,
  ] = await Promise.all([
    Donation.aggregate([
      { $match: donationMatch },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Donation.aggregate([
      { $match: donationMatch },
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    Donation.aggregate([
      { $match: { ...donationMatch, status: 'Completed' } },
      { $group: { _id: '$quantityUnit', totalQuantity: { $sum: '$quantity' }, donationsCount: { $sum: 1 } } },
      { $sort: { totalQuantity: -1 } },
    ]),
    Donation.aggregate([
      { $match: donationMatch },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          created: { $sum: 1 },
          completed: {
            $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0] },
          },
        },
      },
      { $sort: { _id: 1 } },
      { $limit: 30 },
    ]),
    DonationRequest.countDocuments({ status: 'Pending' }),
    Delivery.countDocuments({ status: 'Completed' }),
  ]);

  const statusMap = {};
  let totalDonations = 0;
  for (const row of statusCountsRaw) {
    statusMap[row._id] = row.count;
    totalDonations += row.count;
  }

  return {
    summary: {
      totalDonations,
      availableDonations: statusMap.Available || 0,
      reservedDonations:
        (statusMap.Reserved || 0) +
        (statusMap.Assigned || 0) +
        (statusMap.Collected || 0) +
        (statusMap.Delivered || 0),
      completedDonations: statusMap.Completed || 0,
      expiredDonations: statusMap.Expired || 0,
      cancelledDonations: statusMap.Cancelled || 0,
      pendingRequests: pendingRequestsCount,
      completedPickups: completedPickupsCount,
    },
    quantityDistributedByUnit: distributedByUnitRaw.map((item) => ({
      unit: item._id,
      totalQuantity: Number(item.totalQuantity.toFixed(2)),
      donationsCount: item.donationsCount,
    })),
    categoryDistribution: categoryCountsRaw.map((item) => ({
      category: item._id,
      count: item.count,
    })),
    donationTrends: trendRaw.map((item) => ({
      date: item._id,
      created: item.created,
      completed: item.completed,
    })),
  };
}

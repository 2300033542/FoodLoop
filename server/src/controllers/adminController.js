import { User } from '../models/User.js';
import { Donation } from '../models/Donation.js';
import { DonationRequest } from '../models/DonationRequest.js';
import { Delivery } from '../models/Delivery.js';
import { ActivityLog } from '../models/ActivityLog.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { logActivity } from '../services/activityService.js';
import { syncExpiredDonations } from '../services/expiryService.js';

export const getAdminOverview = asyncHandler(async (_req, res) => {
  await syncExpiredDonations();

  const [
    totalUsers,
    usersByRole,
    totalDonations,
    totalRequests,
    totalDeliveries,
    reportedDonationsCount,
    recentActivity,
  ] = await Promise.all([
    User.countDocuments(),
    User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]),
    Donation.countDocuments(),
    DonationRequest.countDocuments(),
    Delivery.countDocuments(),
    Donation.countDocuments({ 'reports.status': 'Open' }),
    ActivityLog.find({})
      .populate('actor', 'name email role')
      .sort({ createdAt: -1 })
      .limit(25),
  ]);

  res.json({
    success: true,
    data: {
      stats: {
        totalUsers,
        usersByRole,
        totalDonations,
        totalRequests,
        totalDeliveries,
        reportedDonationsCount,
      },
      recentActivity,
    },
  });
});

export const listUsers = asyncHandler(async (_req, res) => {
  const users = await User.find({}).sort({ createdAt: -1 });
  res.json({
    success: true,
    data: { users: users.map((u) => u.toSafeJSON()) },
  });
});

export const updateUser = asyncHandler(async (req, res) => {
  const { role, isActive } = req.body;
  const targetUser = await User.findById(req.params.id);
  if (!targetUser) {
    throw new AppError('User not found.', 404, 'USER_NOT_FOUND');
  }

  if (targetUser._id.toString() === req.user._id.toString() && isActive === false) {
    throw new AppError('Administrators cannot deactivate their own account.', 400, 'SELF_DEACTIVATION_BLOCKED');
  }

  if (role !== undefined) targetUser.role = role;
  if (isActive !== undefined) {
    targetUser.isActive = isActive;
    if (isActive === false) {
      targetUser.tokenVersion += 1;
    }
  }
  await targetUser.save();

  await logActivity({
    actor: req.user._id,
    actorRole: req.user.role,
    action: 'ADMIN_USER_UPDATED',
    entityType: 'User',
    entityId: targetUser._id,
    metadata: { role, isActive },
  });

  res.json({ success: true, data: { user: targetUser.toSafeJSON() } });
});

export const listReportedDonations = asyncHandler(async (_req, res) => {
  const donations = await Donation.find({ 'reports.0': { $exists: true } })
    .populate('donor', 'name email organizationName')
    .populate('reports.reportedBy', 'name email role')
    .sort({ updatedAt: -1 });

  res.json({ success: true, data: { donations } });
});

export const reviewDonationReport = asyncHandler(async (req, res) => {
  const { donationId, reportId } = req.params;
  const { status } = req.body;

  const donation = await Donation.findById(donationId);
  if (!donation) {
    throw new AppError('Donation not found.', 404, 'DONATION_NOT_FOUND');
  }

  const report = donation.reports.id(reportId);
  if (!report) {
    throw new AppError('Report not found.', 404, 'REPORT_NOT_FOUND');
  }

  report.status = status;
  await donation.save();

  await logActivity({
    actor: req.user._id,
    actorRole: req.user.role,
    action: 'ADMIN_REPORT_REVIEWED',
    entityType: 'Donation',
    entityId: donation._id,
    metadata: { reportId, status },
  });

  res.json({ success: true, data: { report } });
});

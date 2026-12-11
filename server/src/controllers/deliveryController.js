import { asyncHandler } from '../utils/asyncHandler.js';
import * as deliveryService from '../services/deliveryService.js';
import { User } from '../models/User.js';

export const listDeliveries = asyncHandler(async (req, res) => {
  const deliveries = await deliveryService.listDeliveries(req.user);
  res.json({ success: true, data: { deliveries } });
});

export const listVolunteers = asyncHandler(async (_req, res) => {
  const volunteers = await User.find({ role: 'volunteer', isActive: true })
    .select('name city organizationName')
    .sort({ name: 1 });
  res.json({
    success: true,
    data: {
      volunteers: volunteers.map((v) => ({
        id: v._id,
        name: v.name,
        city: v.city,
      })),
    },
  });
});

export const acceptPickup = asyncHandler(async (req, res) => {
  const delivery = await deliveryService.acceptPickupAssignment(req.params.id, req.user);
  res.json({ success: true, data: { delivery } });
});

export const assignVolunteer = asyncHandler(async (req, res) => {
  const delivery = await deliveryService.assignVolunteerByCoordinator(
    req.params.id,
    req.user,
    req.body.volunteerId
  );
  res.json({ success: true, data: { delivery } });
});

export const updateDeliveryStatus = asyncHandler(async (req, res) => {
  const delivery = await deliveryService.updateDeliveryStatusByVolunteer(
    req.params.id,
    req.user,
    req.body
  );
  res.json({ success: true, data: { delivery } });
});

export const confirmDelivery = asyncHandler(async (req, res) => {
  const delivery = await deliveryService.confirmDeliveryByNgo(
    req.params.id,
    req.user,
    req.body?.notes || ''
  );
  res.json({ success: true, data: { delivery } });
});

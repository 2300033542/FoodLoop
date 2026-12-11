import { asyncHandler } from '../utils/asyncHandler.js';
import * as requestService from '../services/requestService.js';

export const createRequest = asyncHandler(async (req, res) => {
  const request = await requestService.createDonationRequest(req.params.id, req.user, req.body);
  res.status(201).json({ success: true, data: { request } });
});

export const listRequests = asyncHandler(async (req, res) => {
  const requests = await requestService.listRequestsForUser(req.user);
  res.json({ success: true, data: { requests } });
});

export const approveRequest = asyncHandler(async (req, res) => {
  const result = await requestService.approveRequest(req.params.id, req.user);
  res.json({ success: true, data: result });
});

export const rejectRequest = asyncHandler(async (req, res) => {
  const request = await requestService.rejectRequest(
    req.params.id,
    req.user,
    req.body?.rejectionReason || ''
  );
  res.json({ success: true, data: { request } });
});

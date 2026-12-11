import { asyncHandler } from '../utils/asyncHandler.js';
import * as donationService from '../services/donationService.js';

export const createDonation = asyncHandler(async (req, res) => {
  const donation = await donationService.createDonation(req.user, req.body);
  res.status(201).json({ success: true, data: { donation } });
});

export const listDonations = asyncHandler(async (req, res) => {
  const result = await donationService.listDonations(req.query, req.user || null);
  res.json({ success: true, data: result });
});

export const listMyDonations = asyncHandler(async (req, res) => {
  const donations = await donationService.listMyDonations(req.user);
  res.json({ success: true, data: { donations } });
});

export const getDonationById = asyncHandler(async (req, res) => {
  const donation = await donationService.getDonationById(req.params.id, req.user || null);
  res.json({ success: true, data: { donation } });
});

export const updateDonation = asyncHandler(async (req, res) => {
  const donation = await donationService.updateDonation(req.params.id, req.user, req.body);
  res.json({ success: true, data: { donation } });
});

export const cancelDonation = asyncHandler(async (req, res) => {
  const donation = await donationService.cancelDonation(req.params.id, req.user, req.body.reason);
  res.json({ success: true, data: { donation } });
});

export const reportDonation = asyncHandler(async (req, res) => {
  const result = await donationService.reportDonation(req.params.id, req.user, req.body);
  res.status(201).json({ success: true, data: result });
});

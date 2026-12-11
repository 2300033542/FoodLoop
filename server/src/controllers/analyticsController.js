import { asyncHandler } from '../utils/asyncHandler.js';
import { getPlatformAnalytics } from '../services/analyticsService.js';

export const getAnalytics = asyncHandler(async (req, res) => {
  const scope = req.query.scope === 'mine' ? req.user : null;
  const analytics = await getPlatformAnalytics(scope);
  res.json({ success: true, data: analytics });
});

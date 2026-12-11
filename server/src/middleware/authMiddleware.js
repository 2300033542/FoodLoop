import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const AUTH_COOKIE_NAME = 'foodloop_token';

async function resolveUserFromRequest(req) {
  const token = req.cookies?.[AUTH_COOKIE_NAME];
  if (!token) {
    return null;
  }
  const decoded = jwt.verify(token, env.jwtSecret);
  const user = await User.findById(decoded.sub);
  if (!user || !user.isActive) {
    return null;
  }
  if (typeof decoded.tokenVersion !== 'number' || decoded.tokenVersion !== user.tokenVersion) {
    return null;
  }
  return user;
}

export const requireAuth = asyncHandler(async (req, _res, next) => {
  try {
    const user = await resolveUserFromRequest(req);
    if (!user) {
      return next(new AppError('Authentication required.', 401, 'UNAUTHORIZED'));
    }
    req.user = user;
    return next();
  } catch {
    return next(new AppError('Invalid or expired session.', 401, 'INVALID_TOKEN'));
  }
});

export const optionalAuth = asyncHandler(async (req, _res, next) => {
  try {
    const user = await resolveUserFromRequest(req);
    if (user) {
      req.user = user;
    }
  } catch {
    // Ignore invalid optional auth token and treat as guest
  }
  return next();
});

export function requireRole(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required.', 401, 'UNAUTHORIZED'));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError('You do not have permission to perform this action.', 403, 'FORBIDDEN')
      );
    }
    return next();
  };
}

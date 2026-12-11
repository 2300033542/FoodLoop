import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User, SELF_REGISTER_ROLES } from '../models/User.js';
import { AUTH_COOKIE_NAME } from '../middleware/authMiddleware.js';
import { issueCsrfCookie } from '../middleware/csrfMiddleware.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { logActivity } from '../services/activityService.js';

function signAuthToken(user) {
  return jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
      tokenVersion: user.tokenVersion,
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

function setAuthCookie(res, token) {
  res.cookie(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.isProduction,
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

export const getCsrfToken = asyncHandler(async (_req, res) => {
  const csrfToken = issueCsrfCookie(res);
  res.json({ success: true, data: { csrfToken } });
});

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, role, organizationName, phone, address, city } = req.body;

  if (!SELF_REGISTER_ROLES.includes(role)) {
    throw new AppError('Self-registration is not permitted for this role.', 403, 'ROLE_NOT_ALLOWED');
  }

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    throw new AppError('An account with this email already exists.', 409, 'EMAIL_EXISTS');
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({
    name,
    email: email.toLowerCase(),
    passwordHash,
    role,
    organizationName,
    phone,
    address,
    city,
  });

  const token = signAuthToken(user);
  setAuthCookie(res, token);
  const csrfToken = issueCsrfCookie(res);

  await logActivity({
    actor: user._id,
    actorRole: user.role,
    action: 'USER_REGISTERED',
    entityType: 'User',
    entityId: user._id,
    metadata: { role: user.role },
  });

  res.status(201).json({
    success: true,
    data: {
      user: user.toSafeJSON(),
      csrfToken,
    },
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash');
  if (!user) {
    throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
  }

  if (!user.isActive) {
    throw new AppError('This account has been deactivated. Contact an administrator.', 403, 'ACCOUNT_DISABLED');
  }

  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) {
    throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
  }

  const token = signAuthToken(user);
  setAuthCookie(res, token);
  const csrfToken = issueCsrfCookie(res);

  await logActivity({
    actor: user._id,
    actorRole: user.role,
    action: 'USER_LOGIN',
    entityType: 'User',
    entityId: user._id,
  });

  res.json({
    success: true,
    data: {
      user: user.toSafeJSON(),
      csrfToken,
    },
  });
});

export const logout = asyncHandler(async (req, res) => {
  if (req.user) {
    await User.findByIdAndUpdate(req.user._id, { $inc: { tokenVersion: 1 } });
  }
  res.clearCookie(AUTH_COOKIE_NAME, { path: '/' });
  res.json({ success: true, data: { message: 'Logged out successfully.' } });
});

export const me = asyncHandler(async (req, res) => {
  const csrfToken = issueCsrfCookie(res);
  res.json({
    success: true,
    data: {
      user: req.user.toSafeJSON(),
      csrfToken,
    },
  });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const allowedFields = ['name', 'organizationName', 'phone', 'address', 'city'];
  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      req.user[field] = req.body[field];
    }
  }
  await req.user.save();

  res.json({
    success: true,
    data: { user: req.user.toSafeJSON() },
  });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const userWithPass = await User.findById(req.user._id).select('+passwordHash');

  const isMatch = await bcrypt.compare(currentPassword, userWithPass.passwordHash);
  if (!isMatch) {
    throw new AppError('Current password is incorrect.', 400, 'INVALID_PASSWORD');
  }

  userWithPass.passwordHash = await bcrypt.hash(newPassword, 10);
  userWithPass.tokenVersion += 1;
  await userWithPass.save();

  const token = signAuthToken(userWithPass);
  setAuthCookie(res, token);
  const csrfToken = issueCsrfCookie(res);

  await logActivity({
    actor: userWithPass._id,
    actorRole: userWithPass.role,
    action: 'PASSWORD_CHANGED',
    entityType: 'User',
    entityId: userWithPass._id,
  });

  res.json({
    success: true,
    data: {
      message: 'Password updated successfully.',
      csrfToken,
    },
  });
});

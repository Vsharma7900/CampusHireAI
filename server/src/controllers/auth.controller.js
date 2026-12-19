import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import User from '../models/User.js';
import {
  buildGoogleAuthUrl,
  exchangeCodeForGoogleProfile,
  isGoogleOAuthConfigured,
  resolveUserRoleFromEmail,
} from '../services/googleAuth.service.js';

const SALT_ROUNDS = 10;
const COOKIE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
const OAUTH_STATE_MAX_AGE_MS = 10 * 60 * 1000;
const OAUTH_STATE_COOKIE = 'oauth_state';

function getClientUrl() {
  const primary = (process.env.CLIENT_URL || 'http://localhost:5173')
    .split(',')[0]
    .trim();
  return primary.replace(/\/$/, '');
}

function getCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
  };
}

function sanitizeUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    authProvider: user.authProvider || 'local',
    createdAt: user.createdAt,
  };
}

/**
 * Issue HS256 JWT (Header + Payload + Signature) inside an httpOnly cookie.
 */
function issueAuthCookie(res, user) {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET environment variable is not configured.');
  }

  const token = jwt.sign(
    {
      sub: user._id.toString(),
      email: user.email,
      role: user.role,
    },
    secret,
    {
      algorithm: 'HS256',
      expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    }
  );

  res.cookie('token', token, {
    ...getCookieOptions(),
    maxAge: COOKIE_MAX_AGE_MS,
  });
}

function isMatchingState(expected, actual) {
  if (
    !expected ||
    !actual ||
    typeof expected !== 'string' ||
    typeof actual !== 'string'
  ) {
    return false;
  }
  const expectedBuf = Buffer.from(expected);
  const actualBuf = Buffer.from(actual);
  if (expectedBuf.length !== actualBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

/**
 * POST /api/auth/register
 * Register a new account and set an httpOnly HS256 JWT cookie.
 */
export async function register(req, res, next) {
  try {
    const { name, email, password } = req.body;

    const existing = await User.findOne({ email });
    if (existing) {
      return res
        .status(409)
        .json({ message: 'An account with this email already exists.' });
    }

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    const role = resolveUserRoleFromEmail(email, 'student');
    const user = await User.create({
      name,
      email,
      passwordHash,
      authProvider: 'local',
      role,
    });

    issueAuthCookie(res, user);

    return res.status(201).json({
      user: sanitizeUser(user),
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /api/auth/login
 * Authenticate credentials and issue an httpOnly HS256 JWT cookie.
 */
export async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    if (!user.passwordHash) {
      return res.status(401).json({
        message: 'This account uses Google Sign-In. Please continue with Google.',
      });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    issueAuthCookie(res, user);

    return res.status(200).json({
      user: sanitizeUser(user),
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /api/auth/logout
 * Clear the httpOnly JWT cookie.
 */
export function logout(req, res) {
  res.clearCookie('token', getCookieOptions());
  return res.status(200).json({ message: 'Logged out successfully.' });
}

/**
 * GET /api/auth/me
 * Return the authenticated user attached by verifyToken.
 */
export function getMe(req, res) {
  return res.status(200).json({
    user: sanitizeUser(req.user),
  });
}

/**
 * GET /api/auth/google
 * Initiate Google OAuth2 Authorization Code redirect flow with CSRF state cookie.
 */
export function googleAuthStart(req, res) {
  const clientUrl = getClientUrl();
  if (!isGoogleOAuthConfigured()) {
    return res.redirect(`${clientUrl}/login?error=google_not_configured`);
  }

  const state = crypto.randomBytes(24).toString('hex');
  res.cookie(OAUTH_STATE_COOKIE, state, {
    ...getCookieOptions(),
    maxAge: OAUTH_STATE_MAX_AGE_MS,
  });

  return res.redirect(buildGoogleAuthUrl(state));
}

/**
 * GET /api/auth/google/callback
 * Verify Google OIDC ID token (Header + Payload + Signature), resolve student/admin role,
 * issue httpOnly HS256 JWT cookie, and redirect.
 */
export async function googleAuthCallback(req, res) {
  const clientUrl = getClientUrl();
  const storedState = req.cookies?.[OAUTH_STATE_COOKIE];
  res.clearCookie(OAUTH_STATE_COOKIE, getCookieOptions());

  if (req.query?.error) {
    return res.redirect(`${clientUrl}/login?error=google_access_denied`);
  }

  const code = typeof req.query?.code === 'string' ? req.query.code : '';
  const state = typeof req.query?.state === 'string' ? req.query.state : '';

  if (!code || !isMatchingState(storedState, state)) {
    return res.redirect(`${clientUrl}/login?error=invalid_oauth_state`);
  }

  try {
    const profile = await exchangeCodeForGoogleProfile(code);

    let user = await User.findOne({
      $or: [{ googleId: profile.googleId }, { email: profile.email }],
    });

    if (user) {
      const resolvedRole = resolveUserRoleFromEmail(profile.email, user.role);
      let dirty = false;

      if (!user.googleId) {
        user.googleId = profile.googleId;
        dirty = true;
      }
      if (!user.name && profile.name) {
        user.name = profile.name;
        dirty = true;
      }
      if (user.role !== resolvedRole) {
        user.role = resolvedRole;
        dirty = true;
      }
      if (dirty) {
        await user.save();
      }
    } else {
      const resolvedRole = resolveUserRoleFromEmail(profile.email, 'student');
      user = await User.create({
        name: profile.name,
        email: profile.email,
        authProvider: 'google',
        googleId: profile.googleId,
        role: resolvedRole,
      });
    }

    issueAuthCookie(res, user);

    const destination = user.role === 'admin' ? '/admin' : '/student';
    return res.redirect(`${clientUrl}${destination}`);
  } catch (err) {
    console.error('Google OAuth callback error:', err?.message || err);
    return res.redirect(`${clientUrl}/login?error=google_auth_failed`);
  }
}

/**
 * GET /api/auth/users
 * Admin-only endpoint listing registered users for role assignment.
 */
export async function listUsers(req, res, next) {
  try {
    const users = await User.find({})
      .select('-passwordHash')
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      users: users.map((u) => sanitizeUser(u)),
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * PATCH /api/auth/users/:id/role
 * Admin-only endpoint to assign 'student' or 'admin' role to a user.
 */
export async function updateUserRole(req, res, next) {
  try {
    const { id } = req.params;
    const { role } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid user ID.' });
    }

    if (req.user?._id?.toString() === id && role !== 'admin') {
      return res.status(400).json({
        message: 'Admins cannot demote their own active account.',
      });
    }

    const updatedUser = await User.findByIdAndUpdate(
      id,
      { role },
      { new: true, runValidators: true }
    ).select('-passwordHash');

    if (!updatedUser) {
      return res.status(404).json({ message: 'User not found.' });
    }

    return res.status(200).json({
      user: sanitizeUser(updatedUser),
    });
  } catch (err) {
    return next(err);
  }
}

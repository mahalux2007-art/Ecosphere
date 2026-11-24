import jwt from 'jsonwebtoken';
import asyncHandler from 'express-async-handler';
import User from '../models/User.js';
import { ApiError } from '../utils/apiResponse.js';

/**
 * Verifies the Bearer JWT on the Authorization header and attaches the
 * authenticated user (minus password) to req.user. Rejects missing,
 * malformed, expired or otherwise invalid tokens with 401.
 */
export const protect = asyncHandler(async (req, _res, next) => {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    throw new ApiError(401, 'Not authenticated. Please log in.');
  }

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch (err) {
    const message = err.name === 'TokenExpiredError' ? 'Session expired. Please log in again.' : 'Invalid authentication token.';
    throw new ApiError(401, message);
  }

  const user = await User.findById(payload.sub);
  if (!user) {
    throw new ApiError(401, 'The user for this token no longer exists.');
  }

  req.user = user;
  next();
});

/**
 * Optional authentication: attaches req.user if a valid token is present,
 * but never rejects the request when it's missing. Useful for public
 * endpoints whose response can be personalized when logged in.
 */
export const attachUserIfPresent = asyncHandler(async (req, _res, next) => {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme === 'Bearer' && token) {
    try {
      const payload = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(payload.sub);
      if (user) req.user = user;
    } catch {
      // Invalid/expired token on an optional route — proceed unauthenticated.
    }
  }
  next();
});

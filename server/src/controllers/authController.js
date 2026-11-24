import asyncHandler from 'express-async-handler';
import User from '../models/User.js';
import { generateToken } from '../utils/generateToken.js';
import { sendSuccess, ApiError } from '../utils/apiResponse.js';

// POST /api/auth/register
export const register = asyncHandler(async (req, res) => {
  const { name, email, password, department } = req.body;

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists.');
  }

  // Role is intentionally never read from req.body: public registration
  // can only ever create a student account, regardless of what the
  // request body contains.
  const user = await User.create({
    name,
    email,
    password,
    department,
    role: 'student',
  });

  const token = generateToken(user._id);
  sendSuccess(res, {
    statusCode: 201,
    message: 'Registration successful',
    data: { user: user.toSafeObject(), token },
  });
});

// POST /api/auth/login
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const token = generateToken(user._id);
  sendSuccess(res, {
    message: 'Login successful',
    data: { user: user.toSafeObject(), token },
  });
});

// GET /api/auth/me
export const getMe = asyncHandler(async (req, res) => {
  sendSuccess(res, { message: 'Current user', data: { user: req.user.toSafeObject() } });
});

// POST /api/auth/logout
export const logout = asyncHandler(async (_req, res) => {
  // This API uses stateless JWTs with no server-side session store, so a
  // token cannot be forcibly invalidated server-side before it expires.
  // "Logging out" here means the client must discard its stored token;
  // the token otherwise remains technically valid until JWT_EXPIRES_IN
  // elapses. A production system that needs true server-side revocation
  // would add a token blocklist (e.g. in Redis) keyed by token jti/exp.
  sendSuccess(res, {
    message:
      'Logged out on the client. Note: this JWT is stateless and is not server-side revoked; discard the token on the client and it will stop being accepted once it expires.',
  });
});

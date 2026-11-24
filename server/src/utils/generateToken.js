import jwt from 'jsonwebtoken';

/**
 * Signs a JWT for a given user id. The secret and expiry come from
 * environment variables so they are never hardcoded in source.
 */
export function generateToken(userId) {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is not set.');
  }
  return jwt.sign({ sub: String(userId) }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

import { ApiError } from '../utils/apiResponse.js';

/**
 * Restricts a route to one or more roles. Must run after `protect`.
 * Usage: router.patch('/:id/status', protect, requireRole('moderator'), handler)
 */
export function requireRole(...roles) {
  return (req, _res, next) => {
    if (!req.user) {
      throw new ApiError(401, 'Not authenticated.');
    }
    if (!roles.includes(req.user.role)) {
      throw new ApiError(403, 'You do not have permission to perform this action.');
    }
    next();
  };
}

import { validationResult } from 'express-validator';
import { ApiError } from '../utils/apiResponse.js';

/**
 * Runs after an array of express-validator checks; collects any
 * validation failures into the standard error envelope instead of
 * letting each route handle it ad hoc.
 */
export function validate(req, _res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) return next();

  const errors = result.array().map((e) => ({ field: e.path, message: e.msg }));
  next(new ApiError(400, 'Validation failed', errors));
}

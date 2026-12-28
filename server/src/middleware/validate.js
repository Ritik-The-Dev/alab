import { validationResult } from 'express-validator';

import { ApiError } from '../utils/ApiError.js';

/**
 * Converts express-validator results into one consistent 400 response:
 * { message, errors: [{ field, message }] }
 */
export function validate(req, _res, next) {
  const result = validationResult(req);

  if (result.isEmpty()) {
    return next();
  }

  const errors = result.array({ onlyFirstError: true }).map((error) => ({
    field: error.path || (error.location === 'query' ? 'query' : 'body'),
    message: String(error.msg),
  }));

  throw new ApiError(400, 'Validation failed. Please check the highlighted fields.', errors);
}

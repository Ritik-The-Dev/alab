import jwt from 'jsonwebtoken';

import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { TOKEN_ISSUER } from '../utils/token.js';

/**
 * Verifies the `Authorization: Bearer <token>` header and attaches the
 * matching user document to `req.user`.
 */
export async function requireAuth(req, _res, next) {
  const header = req.get('authorization') || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    throw new ApiError(401, 'Authentication required. Please log in.');
  }

  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret, { issuer: TOKEN_ISSUER });
  } catch (error) {
    if (error?.name === 'TokenExpiredError') {
      throw new ApiError(401, 'Your session has expired. Please log in again.');
    }
    throw new ApiError(401, 'Invalid authentication token. Please log in again.');
  }

  const userId = typeof payload === 'object' ? payload.sub : undefined;
  const user = userId ? await User.findById(userId) : null;

  if (!user) {
    throw new ApiError(401, 'The account linked to this session no longer exists.');
  }

  req.user = user;
  next();
}

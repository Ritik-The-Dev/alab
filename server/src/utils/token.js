import jwt from 'jsonwebtoken';

import { env } from '../config/env.js';

export const TOKEN_ISSUER = 'alab-task-tracker-api';

export function signAuthToken(userId) {
  return jwt.sign({ sub: userId.toString() }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
    issuer: TOKEN_ISSUER,
  });
}

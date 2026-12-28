import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import mongoose from 'mongoose';
import morgan from 'morgan';

import { connectDatabase } from './config/db.js';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import authRoutes from './routes/authRoutes.js';
import taskRoutes from './routes/taskRoutes.js';
import { ApiError } from './utils/ApiError.js';

const app = express();

/**
 * Returns true when the browser request is same-origin with the URL the public
 * deployment was reached on. On Vercel the /api rewrite forwards the original
 * Host and protocol in X-Forwarded-* headers, so this keeps same-origin calls
 * working on every deployment URL (including previews) without listing each one
 * in CLIENT_ORIGIN.
 */
function isSameOriginRequest(req, origin) {
  const forwardedHost = req.get('x-forwarded-host')?.split(',')[0].trim();
  const host = forwardedHost || req.get('host');
  if (!host) {
    return false;
  }

  const forwardedProto = req.get('x-forwarded-proto')?.split(',')[0].trim();
  const protocol = forwardedProto || req.protocol;
  return origin === `${protocol}://${host}`;
}

app.disable('x-powered-by');
app.use(helmet());
app.use(
  cors((req, callback) => {
    const origin = req.get('Origin');

    // Requests without an Origin header (curl, health checks) are allowed.
    if (!origin || env.clientOrigins.includes(origin) || isSameOriginRequest(req, origin)) {
      return callback(null, { origin: true });
    }

    return callback(new ApiError(403, 'This origin is not allowed to access the API.'));
  }),
);

if (!env.isTest) {
  app.use(morgan('dev'));
}

app.use(express.json({ limit: '100kb' }));

// On a serverless platform (Vercel) the Express app handles requests without
// going through src/server.js, so make sure MongoDB is connected before any
// route runs (including the health check). Locally the server connects before
// listening, which makes this a fast no-op.
app.use(async (_req, _res, next) => {
  try {
    await connectDatabase();
    next();
  } catch (error) {
    next(error);
  }
});

app.get('/api/health', (_req, res) => {
  res.json({
    data: {
      status: 'ok',
      database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    },
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/tasks', taskRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;

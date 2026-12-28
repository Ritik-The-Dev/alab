import { ApiError } from '../utils/ApiError.js';

export function notFoundHandler(req, _res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

// Express identifies error middleware by its four parameters, so `next` must stay.
// eslint-disable-next-line no-unused-vars
export function errorHandler(error, _req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  if (error instanceof ApiError) {
    const body = { message: error.message };
    if (error.errors.length > 0) {
      body.errors = error.errors;
    }
    return res.status(error.statusCode).json(body);
  }

  // Malformed JSON from express.json()
  if (error?.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Request body contains invalid JSON.' });
  }

  // Mongoose schema validation failed
  if (error?.name === 'ValidationError') {
    const errors = Object.values(error.errors).map((issue) => ({
      field: issue.path,
      message: issue.message,
    }));
    return res.status(400).json({ message: 'Validation failed.', errors });
  }

  // Invalid MongoDB ObjectId
  if (error?.name === 'CastError') {
    return res.status(400).json({ message: `Invalid value for "${error.path}".` });
  }

  // Unique index violation (for example, duplicate email)
  if (error?.code === 11000) {
    const field = Object.keys(error.keyPattern ?? error.keyValue ?? {})[0] || 'field';
    return res.status(409).json({ message: `A record with that ${field} already exists.` });
  }

  // MongoDB is unreachable (bad URI, IP allowlist, network outage, ...)
  if (
    ['MongooseServerSelectionError', 'MongoServerSelectionError', 'MongoNetworkError', 'MongoNetworkTimeoutError'].includes(
      error?.name,
    )
  ) {
    console.error('Database unavailable:', error.message);
    return res.status(503).json({ message: 'The service is temporarily unavailable. Please try again.' });
  }

  console.error('Unhandled error:', error);
  return res.status(500).json({ message: 'Something went wrong on the server. Please try again later.' });
}

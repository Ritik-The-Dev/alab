/**
 * An error with an HTTP status code that is safe to send to the client.
 * `errors` is an optional list of field-level validation issues.
 */
export class ApiError extends Error {
  constructor(statusCode, message, errors = []) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.errors = errors;
  }
}

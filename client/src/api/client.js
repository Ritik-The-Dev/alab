export const TOKEN_STORAGE_KEY = 'alab_task_tracker_token';
export const AUTH_UNAUTHORIZED_EVENT = 'alab-task-tracker:unauthorized';

const API_BASE_URL = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '');

export class ApiError extends Error {
  constructor(message, status = 0, errors = []) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errors = errors;
  }
}

/**
 * Small fetch wrapper around the JSON API.
 * - Attaches the JWT when `token` is provided.
 * - Throws `ApiError` with a user-safe message and field errors.
 * - Clears an expired/invalid session and notifies AuthProvider on a 401.
 * - Lets successful responses return `{ data, pagination?, message? }` as-is.
 */
export async function apiRequest(path, { method = 'GET', body, token, signal } = {}) {
  const headers = { Accept: 'application/json' };

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch (error) {
    if (error?.name === 'AbortError') throw error;
    throw new ApiError('Unable to reach the server. Please check your connection and try again.');
  }

  const text = await response.text();
  let payload = null;
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = null;
    }
  }

  if (!response.ok) {
    if (response.status === 401 && token) {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      window.dispatchEvent(new Event(AUTH_UNAUTHORIZED_EVENT));
    }

    throw new ApiError(
      payload?.message || `Request failed with status ${response.status}.`,
      response.status,
      Array.isArray(payload?.errors) ? payload.errors : [],
    );
  }

  return payload;
}

// Centralized client for talking to the real EcoSphere backend
// (see /server). Every other service file goes through this module
// instead of calling fetch() directly, so the base URL, auth header,
// and error shape are handled in exactly one place.

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const TOKEN_KEY = 'ecosphere:authToken';

export class ApiError extends Error {
  constructor(message, status, errors = []) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errors = errors;
  }
}

export function getToken() {
  try {
    return window.localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token) {
  try {
    if (token) window.localStorage.setItem(TOKEN_KEY, token);
    else window.localStorage.removeItem(TOKEN_KEY);
  } catch {
    // localStorage unavailable — the session just won't persist across reloads.
  }
}

/**
 * Low-level JSON request helper. Always resolves to the response's `data`
 * field on success; always throws an ApiError (with a friendly message,
 * HTTP status, and any field-level validation errors) on failure.
 */
async function request(path, { method = 'GET', body, auth = true, headers = {} } = {}) {
  const finalHeaders = { ...headers };
  if (body !== undefined) finalHeaders['Content-Type'] = 'application/json';
  if (auth) {
    const token = getToken();
    if (token) finalHeaders.Authorization = `Bearer ${token}`;
  }

  let res;
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      method,
      headers: finalHeaders,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(
      'Could not reach the EcoSphere server. Make sure the backend is running and VITE_API_URL is correct.',
      0,
      []
    );
  }

  let payload = null;
  try {
    payload = await res.json();
  } catch {
    // Non-JSON response (e.g. a proxy error page) — fall through with payload=null.
  }

  if (!res.ok) {
    const message = payload?.message || `Request failed with status ${res.status}`;
    throw new ApiError(message, res.status, payload?.errors || []);
  }

  return { data: payload?.data, meta: payload?.meta, message: payload?.message };
}

export const api = {
  get: (path, opts) => request(path, { ...opts, method: 'GET' }),
  post: (path, body, opts) => request(path, { ...opts, method: 'POST', body }),
  patch: (path, body, opts) => request(path, { ...opts, method: 'PATCH', body }),
  delete: (path, opts) => request(path, { ...opts, method: 'DELETE' }),
};

/**
 * Uploads an image file (multipart) and returns the hosted URL. Used by
 * the report form's photo upload before the report itself is created.
 */
export async function uploadImage(file) {
  const token = getToken();
  const form = new FormData();
  form.append('image', file);

  let res;
  try {
    res = await fetch(`${BASE_URL}/uploads/image`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: form,
    });
  } catch {
    throw new ApiError('Could not reach the EcoSphere server to upload the image.', 0, []);
  }

  const payload = await res.json().catch(() => null);
  if (!res.ok) {
    throw new ApiError(payload?.message || 'Image upload failed.', res.status, payload?.errors || []);
  }
  return payload.data; // { url, publicId }
}

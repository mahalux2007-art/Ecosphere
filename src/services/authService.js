// Real authentication against the EcoSphere backend (see /server).
// A JWT is stored in localStorage and attached to every authenticated
// request by apiClient.js. Role is whatever the backend account actually
// has — it can never be changed from the client.

import { api, getToken, setToken } from './apiClient';
import { networkDelay } from '../utils/storage';

function toSession(user) {
  return {
    user,
    role: user.role,
    loggedInAt: new Date().toISOString(),
  };
}

export async function getSession() {
  const token = getToken();
  if (!token) return null;
  try {
    const { data } = await api.get('/auth/me');
    return toSession(data.user);
  } catch {
    // Token missing/expired/invalid — clear it so the app treats this as logged out.
    setToken(null);
    return null;
  }
}

// AuthProvider uses this only as a cheap initial value before the async
// getSession() call resolves and sets the real, verified session; consumers
// always gate rendering on `loading` rather than trusting this directly.
export function getSessionSync() {
  return null;
}

export async function login({ email, password }) {
  const { data } = await api.post('/auth/login', { email, password }, { auth: false });
  setToken(data.token);
  return toSession(data.user);
}

export async function register({ fullName, studentEmail, password, department }) {
  const { data } = await api.post(
    '/auth/register',
    { name: fullName, email: studentEmail, password, department },
    { auth: false }
  );
  setToken(data.token);
  return toSession(data.user);
}

export async function logout() {
  try {
    await api.post('/auth/logout', undefined);
  } catch {
    // Even if the network call fails, still discard the local token below.
  }
  setToken(null);
  await networkDelay(100);
}

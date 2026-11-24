// Real profile data from the EcoSphere backend, for everything the backend
// actually models (name, email, department, achievements, report counts).
// The backend's User model has no `bio` or `year` field (see
// server/src/models/User.js) — those two stay as a small, clearly-local
// overlay in localStorage so the existing profile UI keeps working without
// silently inventing server-side persistence that doesn't exist.

import { api } from './apiClient';
import { readJSON, writeJSON } from '../utils/storage';

const EXTRAS_KEY = 'profileLocalExtras'; // { bio, year } — demo-only, not on the backend

function readExtras() {
  return readJSON(EXTRAS_KEY, { bio: '', year: '' });
}

function toFrontendProfile(user, reportsSubmitted, issuesResolved) {
  const extras = readExtras();
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    department: user.department || '',
    major: user.department || '',
    year: extras.year || '',
    bio: extras.bio || '',
    avatarInitials: (user.name || '')
      .split(' ')
      .map((p) => p[0])
      .join('')
      .slice(0, 2)
      .toUpperCase(),
    reportsSubmitted,
    issuesResolved,
    achievements: (user.achievements || []).map((a) => ({
      id: a.key,
      label: a.label,
      description: a.description,
      earned: true,
      earnedAt: a.earnedAt,
    })),
  };
}

export async function getProfile() {
  const [{ data: meData }, { data: reportsData }] = await Promise.all([
    api.get('/users/me'),
    api.get('/reports/my'),
  ]);

  const myReports = reportsData?.reports ?? [];
  const reportsSubmitted = myReports.length;
  const issuesResolved = myReports.filter((r) => r.status === 'Resolved').length;

  return toFrontendProfile(meData.user, reportsSubmitted, issuesResolved);
}

export async function updateProfile(partial) {
  const payload = {};
  if (partial.name !== undefined) payload.name = partial.name;
  // The edit form's "Major" field maps onto the backend's `department`.
  if (partial.major !== undefined) payload.department = partial.major;

  await api.patch('/users/me', payload);

  // bio/year aren't backend fields — keep them in the local-only overlay.
  const extras = readExtras();
  if (partial.bio !== undefined) extras.bio = partial.bio;
  if (partial.year !== undefined) extras.year = partial.year;
  writeJSON(EXTRAS_KEY, extras);

  return getProfile();
}

const ACTIVITY_TYPE_MAP = {
  report_submitted: 'report',
  report_resolved: 'resolved',
  initiative_joined: 'initiative',
  initiative_completed: 'initiative',
  listing_reuse_completed: 'initiative',
  achievement_earned: 'achievement',
};

export async function getMyActivity(limit = 5) {
  const { data } = await api.get(`/users/me/activity?limit=${limit}`);
  return (data.activity || []).map((a) => ({
    id: a._id,
    type: ACTIVITY_TYPE_MAP[a.type] || 'report',
    detail: a.description,
    date: a.createdAt,
  }));
}

// Real data-access layer for community initiatives, backed by the
// EcoSphere backend's /api/initiatives/* endpoints. Keeps the exact shape
// InitiativeCard/Profile already expect (id, date, type, goalCount, joined).

import { api, getToken } from './apiClient';

// Backend statuses are Upcoming/Active/Completed; the existing UI's filter
// chips and copy use Upcoming/Ongoing/Completed.
const STATUS_TO_FRONTEND = { Upcoming: 'Upcoming', Active: 'Ongoing', Completed: 'Completed' };
const STATUS_TO_BACKEND = { Upcoming: 'Upcoming', Ongoing: 'Active', Completed: 'Completed' };

function toFrontendInitiative(i, joinedIds) {
  const participantCount = i.participantCount ?? (i.participants ? i.participants.length : 0);
  return {
    id: i._id,
    title: i.title,
    description: i.description,
    type: i.category || 'General',
    location: i.location,
    date: i.eventDate,
    status: STATUS_TO_FRONTEND[i.status] || i.status,
    participantCount,
    goalCount: i.maxParticipants || Math.max(participantCount, 1),
    joined: joinedIds.has(i._id),
  };
}

async function currentUserId() {
  if (!getToken()) return null;
  const { data } = await api.get('/auth/me');
  return data.user.id;
}

export async function getInitiatives() {
  const [{ data }, userId] = await Promise.all([
    api.get('/initiatives?limit=50', { auth: false }),
    currentUserId(),
  ]);

  const items = data.initiatives || [];
  const joinedIds = new Set(
    userId ? items.filter((i) => (i.participants || []).some((p) => String(p) === String(userId))).map((i) => i._id) : []
  );

  return items.map((i) => toFrontendInitiative(i, joinedIds)).sort((a, b) => new Date(a.date) - new Date(b.date));
}

export async function joinInitiative(id) {
  await api.post(`/initiatives/${id}/join`);
  return getInitiatives();
}

export async function leaveInitiative(id) {
  await api.delete(`/initiatives/${id}/join`);
  return getInitiatives();
}

export async function updateInitiativeStatus(id, frontendStatus) {
  const status = STATUS_TO_BACKEND[frontendStatus] || frontendStatus;
  await api.patch(`/initiatives/${id}/status`, { status });
  return getInitiatives();
}

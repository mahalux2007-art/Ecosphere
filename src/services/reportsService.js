// Real data-access layer for environmental reports, backed by the
// EcoSphere backend's /api/reports/* endpoints. Each function keeps the
// exact shape the existing components already expect (id, date,
// reporterName, etc.) so no component code needed to change.

import { api, uploadImage as apiUploadImage } from './apiClient';

function toFrontendReport(r) {
  return {
    id: r._id,
    title: r.title,
    description: r.description,
    category: r.category,
    location: r.location,
    status: r.status,
    date: r.createdAt,
    reporterName: r.createdBy?.name || 'Unknown',
    imageUrl: r.imageUrl || null,
    moderatorNotes: r.moderatorNotes || '',
    resolvedAt: r.resolvedAt || null,
    upvoteCount: r.upvoteCount ?? (r.upvotes ? r.upvotes.length : 0),
  };
}

export async function getReports() {
  const { data } = await api.get('/reports?limit=50&sort=newest', { auth: false });
  return (data.reports || []).map(toFrontendReport);
}

export async function getReportById(id) {
  const { data } = await api.get(`/reports/${id}`, { auth: false });
  return data.report ? toFrontendReport(data.report) : null;
}

export async function getMyReports() {
  const { data } = await api.get('/reports/my');
  return (data.reports || []).map(toFrontendReport);
}

/**
 * Creates a report. If `data.imageUrl` holds a File (selected via the
 * ImageUpload component), it's uploaded to the backend's image storage
 * first and swapped for the resulting hosted URL before the report itself
 * is created.
 */
export async function createReport(data) {
  let imageUrl = null;
  if (data.imageUrl instanceof File) {
    const uploaded = await apiUploadImage(data.imageUrl);
    imageUrl = uploaded.url;
  }

  const { data: created } = await api.post('/reports', {
    title: data.title,
    description: data.description,
    category: data.category,
    location: data.location,
    imageUrl,
  });
  return toFrontendReport(created.report);
}

export async function updateReportStatus(id, status) {
  const { data } = await api.patch(`/reports/${id}/status`, { status });
  return toFrontendReport(data.report);
}

export async function updateReport(id, partial) {
  const { data } = await api.patch(`/reports/${id}`, partial);
  return toFrontendReport(data.report);
}

export async function deleteReport(id) {
  await api.delete(`/reports/${id}`);
}

export async function toggleUpvote(id) {
  const { data } = await api.post(`/reports/${id}/upvote`);
  return data; // { upvoted, upvoteCount }
}

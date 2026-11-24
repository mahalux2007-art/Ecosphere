// Real analytics, backed by the EcoSphere backend's /api/analytics/*
// aggregation endpoints (public, read-only, no personal data). Field
// names/shape are kept identical to what the Profile page's charts/KPIs
// already expect.

import { api } from './apiClient';
import { getReports } from './reportsService';
import { getInitiatives } from './initiativesService';
import { REPORT_STATUSES } from '../data/constants';

const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export async function getAnalyticsOverview(period = '6m') {
  const months = { '3m': 3, '6m': 6, '12m': 12 }[period] ?? 6;

  const [{ data: overview }, { data: categoryData }, { data: monthlyData }, { data: trendData }, reports, initiatives] =
    await Promise.all([
      api.get('/analytics/overview', { auth: false }),
      api.get('/analytics/reports-by-category', { auth: false }),
      api.get(`/analytics/monthly-reports?months=${months}`, { auth: false }),
      api.get(`/analytics/resolution-trends?months=${months}`, { auth: false }),
      getReports(),
      getInitiatives(),
    ]);

  const stageCounts = REPORT_STATUSES.map((status) => ({
    status,
    count: reports.filter((r) => r.status === status).length,
  }));

  const activeInitiatives = initiatives.filter((i) => i.status !== 'Completed').length;

  return {
    kpis: {
      reportsResolved: overview.resolvedReports,
      totalReports: overview.totalReports,
      resolutionRate: overview.totalReports ? Math.round((overview.resolvedReports / overview.totalReports) * 100) : 0,
      activeInitiatives,
      communityParticipation: overview.totalInitiativeParticipants,
      stageCounts,
    },
    monthlyReports: (monthlyData.monthly || []).map((d) => ({
      month: MONTH_LABELS[d.month - 1],
      reports: d.reports,
    })),
    resolutionTrends: (trendData.trends || []).map((d) => ({
      month: MONTH_LABELS[d.month - 1],
      resolved: d.resolved,
      submitted: d.submitted,
    })),
    categoryBreakdown: (categoryData.breakdown || []).map((d) => ({ name: d.category, value: d.count })),
  };
}

import asyncHandler from 'express-async-handler';
import Report from '../models/Report.js';
import Listing from '../models/Listing.js';
import Initiative from '../models/Initiative.js';
import User from '../models/User.js';
import { sendSuccess } from '../utils/apiResponse.js';

// GET /api/analytics/overview
export const getOverview = asyncHandler(async (_req, res) => {
  const [
    totalReports,
    resolvedReports,
    totalListings,
    availableListings,
    participantAgg,
    ecoPointsAgg,
  ] = await Promise.all([
    Report.countDocuments({}),
    Report.countDocuments({ status: 'Resolved' }),
    Listing.countDocuments({}),
    Listing.countDocuments({ status: 'Available' }),
    Initiative.aggregate([
      {
        $project: {
          participantCount: { $size: { $ifNull: ['$participants', []] } },
          participants: 1,
        },
      },
      {
        $group: {
          _id: null,
          totalParticipations: { $sum: '$participantCount' },
          allParticipants: { $push: '$participants' },
        },
      },
    ]),
    User.aggregate([{ $group: { _id: null, totalEcoPoints: { $sum: '$ecoPoints' } } }]),
  ]);

  const totalInitiativeParticipants = participantAgg[0]?.totalParticipations ?? 0;
  const uniqueParticipants = new Set(
    (participantAgg[0]?.allParticipants ?? []).flat().map((id) => String(id))
  );

  sendSuccess(res, {
    message: 'Analytics overview',
    data: {
      totalReports,
      resolvedReports,
      pendingReports: totalReports - resolvedReports,
      totalListings,
      availableListings,
      totalInitiativeParticipants,
      totalParticipatingUsers: uniqueParticipants.size,
      totalEcoPointsEarned: ecoPointsAgg[0]?.totalEcoPoints ?? 0,
    },
  });
});

// GET /api/analytics/reports-by-category
export const getReportsByCategory = asyncHandler(async (_req, res) => {
  const breakdown = await Report.aggregate([
    { $group: { _id: '$category', count: { $sum: 1 } } },
    { $project: { _id: 0, category: '$_id', count: 1 } },
    { $sort: { category: 1 } },
  ]);
  sendSuccess(res, { message: 'Reports by category', data: { breakdown } });
});

// GET /api/analytics/monthly-reports
export const getMonthlyReports = asyncHandler(async (req, res) => {
  const months = Math.min(parseInt(req.query.months, 10) || 6, 24);
  const since = new Date();
  since.setMonth(since.getMonth() - (months - 1));
  since.setDate(1);
  since.setHours(0, 0, 0, 0);

  const monthly = await Report.aggregate([
    { $match: { createdAt: { $gte: since } } },
    {
      $group: {
        _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
        reports: { $sum: 1 },
      },
    },
    { $sort: { '_id.year': 1, '_id.month': 1 } },
    {
      $project: {
        _id: 0,
        year: '$_id.year',
        month: '$_id.month',
        reports: 1,
      },
    },
  ]);

  sendSuccess(res, { message: 'Monthly reports', data: { monthly } });
});

// GET /api/analytics/resolution-trends
export const getResolutionTrends = asyncHandler(async (req, res) => {
  const months = Math.min(parseInt(req.query.months, 10) || 6, 24);
  const since = new Date();
  since.setMonth(since.getMonth() - (months - 1));
  since.setDate(1);
  since.setHours(0, 0, 0, 0);

  const [submittedByMonth, resolvedByMonth] = await Promise.all([
    Report.aggregate([
      { $match: { createdAt: { $gte: since } } },
      {
        $group: {
          _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
          submitted: { $sum: 1 },
        },
      },
    ]),
    Report.aggregate([
      { $match: { resolvedAt: { $gte: since, $ne: null } } },
      {
        $group: {
          _id: { year: { $year: '$resolvedAt' }, month: { $month: '$resolvedAt' } },
          resolved: { $sum: 1 },
        },
      },
    ]),
  ]);

  const key = (y, m) => `${y}-${String(m).padStart(2, '0')}`;
  const submittedMap = new Map(submittedByMonth.map((d) => [key(d._id.year, d._id.month), d.submitted]));
  const resolvedMap = new Map(resolvedByMonth.map((d) => [key(d._id.year, d._id.month), d.resolved]));

  const trends = [];
  const cursor = new Date(since);
  for (let i = 0; i < months; i += 1) {
    const y = cursor.getFullYear();
    const m = cursor.getMonth() + 1;
    const k = key(y, m);
    trends.push({ year: y, month: m, submitted: submittedMap.get(k) || 0, resolved: resolvedMap.get(k) || 0 });
    cursor.setMonth(cursor.getMonth() + 1);
  }

  sendSuccess(res, { message: 'Resolution trends', data: { trends } });
});

// GET /api/analytics/impact
export const getImpact = asyncHandler(async (_req, res) => {
  const [totalReports, resolvedReports, totalInitiatives, totalListingsShared, participantAgg] = await Promise.all([
    Report.countDocuments({}),
    Report.countDocuments({ status: 'Resolved' }),
    Initiative.countDocuments({}),
    Listing.countDocuments({ status: 'Completed' }),
    Initiative.aggregate([
      { $project: { count: { $size: { $ifNull: ['$participants', []] } } } },
      { $group: { _id: null, total: { $sum: '$count' } } },
    ]),
  ]);

  sendSuccess(res, {
    message: 'Sustainability impact indicators',
    data: {
      measured: {
        totalReportsFiled: totalReports,
        issuesResolved: resolvedReports,
        initiativesRun: totalInitiatives,
        initiativeParticipations: participantAgg[0]?.total ?? 0,
        itemsSuccessfullyReused: totalListingsShared,
      },
      // Explicitly NOT estimated/fabricated: this API has no sensors or
      // utility-billing integration, so it reports real, counted activity
      // only. Any "gallons of water saved" or "kg of CO2 avoided" figure
      // would be an invented number, not a measurement, and is deliberately
      // left out until a real data source is integrated.
      note:
        'All figures above are counted directly from database records. This endpoint does not estimate or fabricate environmental impact metrics (e.g. water, energy or carbon savings) — those would require integration with real campus facilities/utility data that this demo project does not have.',
    },
  });
});

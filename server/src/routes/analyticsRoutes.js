import { Router } from 'express';
import {
  getOverview,
  getReportsByCategory,
  getMonthlyReports,
  getResolutionTrends,
  getImpact,
} from '../controllers/analyticsController.js';

const router = Router();

// Analytics are read-only, platform-wide aggregates with no personal data,
// so they're left public (not behind `protect`) to match the frontend's
// existing public-ish analytics views. Flip this to `protect` easily if
// the data should be restricted to logged-in users only.
router.get('/overview', getOverview);
router.get('/reports-by-category', getReportsByCategory);
router.get('/monthly-reports', getMonthlyReports);
router.get('/resolution-trends', getResolutionTrends);
router.get('/impact', getImpact);

export default router;

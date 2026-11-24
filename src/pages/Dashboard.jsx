import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { FileWarning, CheckCircle2, Plus, Users2 } from 'lucide-react';
import Avatar from '../components/ui/Avatar';
import Card from '../components/ui/Card';
import SummaryCard from '../components/dashboard/SummaryCard';
import RecentReportsCard from '../components/dashboard/RecentReportsCard';
import ChallengesCard from '../components/dashboard/ChallengesCard';
import ActivityFeed from '../components/dashboard/ActivityFeed';
import WeeklyActivityChart from '../components/dashboard/WeeklyActivityChart';
import TipCard from '../components/dashboard/TipCard';
import StageProgressBar from '../components/analytics/StageProgressBar';
import { CardSkeleton } from '../components/ui/Skeleton';
import { useAuth } from '../hooks/AuthContext';
import { getMyReports } from '../services/reportsService';
import { getMyActivity } from '../services/profileService';
import { REPORT_STATUSES } from '../data/constants';
import { SEED_CHALLENGES, SUSTAINABILITY_TIPS } from '../data/seedData';

const WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

// Buckets this user's own reports by day of the week they were submitted,
// over the last 7 days — real data, computed client-side, since the
// backend doesn't (yet) expose a dedicated weekly-activity endpoint.
function buildWeeklyActivity(reports) {
  const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const counts = Array(7).fill(0);
  reports
    .filter((r) => new Date(r.date).getTime() >= sevenDaysAgo)
    .forEach((r) => {
      counts[new Date(r.date).getDay()] += 1;
    });
  // Re-order so the chart reads Mon..Sun rather than starting on Sunday.
  return [1, 2, 3, 4, 5, 6, 0].map((dayIndex) => ({
    day: WEEKDAY_LABELS[dayIndex],
    reports: counts[dayIndex],
  }));
}

export default function Dashboard() {
  const { user } = useAuth();
  const [reports, setReports] = useState(null);
  const [activity, setActivity] = useState(null);

  useEffect(() => {
    getMyReports().then(setReports);
    getMyActivity(8).then((items) => setActivity(items.map((a) => ({ ...a, actor: user?.name }))));
  }, [user?.name]);

  const tip = useMemo(
    () => SUSTAINABILITY_TIPS[Math.floor(Math.random() * SUSTAINABILITY_TIPS.length)],
    []
  );

  const myReports = reports ?? [];
  const resolvedCount = myReports.filter((r) => r.status === 'Resolved').length;
  const stageCounts = REPORT_STATUSES.map((status) => ({
    status,
    count: myReports.filter((r) => r.status === status).length,
  }));
  const weekly = reports === null ? null : buildWeeklyActivity(reports);

  return (
    <div>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <Avatar name={user?.name} size="lg" />
          <div>
            <h1 className="text-xl font-bold text-ink sm:text-2xl">Welcome back, {user?.name?.split(' ')[0]} 👋</h1>
            <p className="text-sm text-muted">{user?.department}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/reports/new" className="btn-primary">
            <Plus size={16} /> Report an Issue
          </Link>
          <Link to="/initiatives" className="btn-secondary">
            <Users2 size={16} /> Explore Initiatives
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <SummaryCard icon={FileWarning} label="Reports Submitted" value={myReports.length} accent="bg-sky-50 text-sky-700" />
        <SummaryCard icon={CheckCircle2} label="Issues Resolved" value={resolvedCount} accent="bg-forest-100 text-forest-700" />
      </div>

      {reports !== null && myReports.length > 0 && (
        <Card className="mt-4 p-5">
          <h3 className="mb-3 text-sm font-semibold text-ink">Your reports: all stages of completion</h3>
          <StageProgressBar stages={stageCounts} total={myReports.length} />
        </Card>
      )}

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {reports === null ? (
            <div className="grid gap-4"><CardSkeleton /></div>
          ) : (
            <RecentReportsCard reports={myReports.slice(0, 4)} />
          )}

          {weekly === null ? <CardSkeleton /> : <WeeklyActivityChart data={weekly} />}

          {activity === null ? <CardSkeleton /> : <ActivityFeed items={activity} />}
        </div>

        <div className="space-y-6">
          <TipCard tip={tip} />
          <ChallengesCard challenges={SEED_CHALLENGES} />
          {resolvedCount > 0 && (
            <div className="card p-5">
              <h3 className="text-sm font-semibold text-ink">Nice work!</h3>
              <p className="mt-1.5 text-sm text-muted">
                {resolvedCount} of your reports have been resolved this semester. Keep an eye out for more.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

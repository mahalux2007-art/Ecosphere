const STAGE_STYLES = {
  Submitted: { bar: 'bg-sky-500', dot: 'bg-sky-500', text: 'text-sky-700' },
  'Under Review': { bar: 'bg-amber-500', dot: 'bg-amber-500', text: 'text-amber-700' },
  'In Progress': { bar: 'bg-violet-500', dot: 'bg-violet-500', text: 'text-violet-700' },
  Resolved: { bar: 'bg-forest-500', dot: 'bg-forest-500', text: 'text-forest-700' },
};

export default function StageProgressBar({ stages, total }) {
  const safeTotal = Math.max(total, 1);

  return (
    <div>
      <div className="flex h-3 w-full overflow-hidden rounded-full bg-forest-50">
        {stages.map(({ status, count }) => {
          const pct = (count / safeTotal) * 100;
          if (pct <= 0) return null;
          const style = STAGE_STYLES[status] || STAGE_STYLES.Submitted;
          return (
            <div
              key={status}
              className={`h-full transition-all duration-500 ${style.bar}`}
              style={{ width: `${pct}%` }}
              title={`${status}: ${count}`}
            />
          );
        })}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stages.map(({ status, count }) => {
          const style = STAGE_STYLES[status] || STAGE_STYLES.Submitted;
          const pct = total ? Math.round((count / total) * 100) : 0;
          return (
            <div key={status} className="flex items-start gap-2">
              <span className={`mt-1 h-2 w-2 shrink-0 rounded-full ${style.dot}`} />
              <div>
                <p className="text-sm font-bold text-ink">
                  {count} <span className="text-xs font-normal text-muted">({pct}%)</span>
                </p>
                <p className="text-[0.7rem] text-muted">{status}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

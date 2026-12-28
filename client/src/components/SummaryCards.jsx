import { AlertCircle, CheckCheck, CircleDot, Clock3, Layers3, RefreshCw } from 'lucide-react';

const SUMMARY_CARDS = [
  {
    key: 'total',
    label: 'Total tasks',
    icon: Layers3,
    meta: (summary) =>
      summary.total === 0
        ? 'No tasks yet'
        : `${Math.round((summary.done / summary.total) * 100)}% of all tasks completed`,
  },
  { key: 'todo', label: 'To do', icon: CircleDot, meta: () => 'Ready to pick up' },
  { key: 'in_progress', label: 'In progress', icon: Clock3, meta: () => 'Work in motion' },
  { key: 'done', label: 'Done', icon: CheckCheck, meta: () => 'Completed and closed' },
];

export default function SummaryCards({
  summary,
  isLoading,
  error,
  activeStatus,
  onSelectStatus,
  onRetry,
}) {
  if (isLoading) {
    return (
      <section className="summary-grid" aria-label="Task summary" aria-busy="true">
        {SUMMARY_CARDS.map((card) => (
          <div
            key={card.key}
            className={`summary-card summary-card--${card.key} summary-card--skeleton`}
            aria-hidden="true"
          >
            <div className="summary-top">
              <span className="skeleton skeleton-line skeleton-line--label" />
              <span className="skeleton skeleton-icon" />
            </div>
            <span className="skeleton skeleton-value" />
            <span className="skeleton skeleton-line skeleton-line--meta" />
          </div>
        ))}
      </section>
    );
  }

  if (error) {
    return (
      <section className="summary-error" role="alert">
        <span className="summary-error-icon" aria-hidden="true">
          <AlertCircle size={22} />
        </span>
        <div className="summary-error-copy">
          <h2>Task summary is unavailable</h2>
          <p>{error}</p>
        </div>
        <button type="button" className="btn btn-secondary btn-sm" onClick={onRetry}>
          <RefreshCw size={15} aria-hidden="true" />
          Try again
        </button>
      </section>
    );
  }

  return (
    <section className="summary-grid" aria-label="Task summary">
      {SUMMARY_CARDS.map(({ key, label, icon: Icon, meta }) => {
        const value = summary?.[key] ?? 0;
        const isActive = key === 'total' ? activeStatus === '' : activeStatus === key;

        return (
          <button
            key={key}
            type="button"
            className={`summary-card summary-card--${key}${isActive ? ' is-active' : ''}`}
            onClick={() => onSelectStatus(key === 'total' ? '' : key)}
            aria-pressed={isActive}
            title={
              key === 'total'
                ? 'Show tasks in every status'
                : `Show only ${label.toLowerCase()} tasks`
            }
          >
            <span className="summary-top">
              <span className="summary-label">{label}</span>
              <span className="summary-icon" aria-hidden="true">
                <Icon size={19} />
              </span>
            </span>
            <span className="summary-value">{value}</span>
            <span className="summary-meta">{meta(summary ?? { total: 0, todo: 0, in_progress: 0, done: 0 })}</span>
          </button>
        );
      })}
    </section>
  );
}

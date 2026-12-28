import { AlertTriangle, ClipboardList, Plus, RefreshCw, SearchX } from 'lucide-react';

import TaskCard from './TaskCard.jsx';

const SKELETON_KEYS = ['s1', 's2', 's3', 's4', 's5', 's6'];

function TaskSkeletons() {
  return (
    <div className="task-grid" aria-label="Loading tasks" aria-busy="true">
      {SKELETON_KEYS.map((key) => (
        <div key={key} className="task-card task-card--skeleton" aria-hidden="true">
          <div className="task-card-top">
            <span className="skeleton skeleton-pill" />
            <span className="skeleton skeleton-pill skeleton-pill--short" />
          </div>
          <span className="skeleton skeleton-title" />
          <span className="skeleton skeleton-text" />
          <span className="skeleton skeleton-text" />
          <span className="skeleton skeleton-text skeleton-text--short" />
          <div className="task-card-footer">
            <span className="skeleton skeleton-due" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function TaskList({
  tasks,
  isLoading,
  error,
  onRetry,
  onEdit,
  onDelete,
  hasActiveFilters,
  onClearFilters,
  onCreate,
}) {
  if (isLoading) {
    return <TaskSkeletons />;
  }

  if (error) {
    return (
      <div className="state-panel" role="alert">
        <span className="state-icon state-icon--danger" aria-hidden="true">
          <AlertTriangle size={26} />
        </span>
        <h3>We couldn&apos;t load your tasks</h3>
        <p>{error}</p>
        <button type="button" className="btn btn-secondary" onClick={onRetry}>
          <RefreshCw size={16} aria-hidden="true" />
          Try again
        </button>
      </div>
    );
  }

  if (tasks.length === 0) {
    if (hasActiveFilters) {
      return (
        <div className="state-panel">
          <span className="state-icon" aria-hidden="true">
            <SearchX size={26} />
          </span>
          <h3>No tasks match these filters</h3>
          <p>Try a different search term or clear the active filters to see more of your tasks.</p>
          <button type="button" className="btn btn-secondary" onClick={onClearFilters}>
            Clear filters
          </button>
        </div>
      );
    }

    return (
      <div className="state-panel">
        <span className="state-icon state-icon--primary" aria-hidden="true">
          <ClipboardList size={26} />
        </span>
        <h3>No tasks yet</h3>
        <p>Your tasks will show up here. Add your first task and start planning your day.</p>
        {onCreate ? (
          <button type="button" className="btn btn-primary" onClick={onCreate}>
            <Plus size={17} aria-hidden="true" />
            Add your first task
          </button>
        ) : null}
      </div>
    );
  }

  return (
    <div className="task-grid">
      {tasks.map((task) => (
        <TaskCard key={task.id} task={task} onEdit={onEdit} onDelete={onDelete} />
      ))}
    </div>
  );
}

import { CalendarDays, CheckCircle2, Circle, Clock3, Pencil, Trash2 } from 'lucide-react';

import { getPriorityLabel, getStatusLabel } from '../api/tasks.js';
import { getDueDateMeta } from '../utils/dates.js';

const STATUS_ICONS = {
  todo: Circle,
  in_progress: Clock3,
  done: CheckCircle2,
};

export default function TaskCard({ task, onEdit, onDelete, isBusy = false }) {
  const StatusIcon = STATUS_ICONS[task.status] ?? Circle;
  const due = getDueDateMeta(task.dueDate, task.status);
  const showActions = Boolean(onEdit || onDelete);

  return (
    <article
      className={`task-card task-card--${task.status}${isBusy ? ' is-busy' : ''}`}
      aria-busy={isBusy || undefined}
    >
      <div className="task-card-top">
        <span className={`badge badge--status badge--${task.status}`}>
          <StatusIcon size={14} aria-hidden="true" />
          {getStatusLabel(task.status)}
        </span>
        <span className={`badge badge--priority badge--${task.priority}`}>
          <span className="priority-dot" aria-hidden="true" />
          {getPriorityLabel(task.priority)}
        </span>
      </div>

      <h3 className="task-title">{task.title}</h3>

      {task.description ? <p className="task-description">{task.description}</p> : null}

      <div className={`task-card-footer${showActions ? '' : ' task-card-footer--plain'}`}>
        <span className={`task-due task-due--${due.tone}`} title={due.title}>
          <CalendarDays size={15} aria-hidden="true" />
          <span>{due.label}</span>
        </span>

        {showActions ? (
          <div className="task-actions">
            {onEdit ? (
              <button
                type="button"
                className="icon-btn task-action"
                onClick={() => onEdit(task)}
                aria-label={`Edit ${task.title}`}
                title="Edit task"
                disabled={isBusy}
              >
                <Pencil size={16} aria-hidden="true" />
              </button>
            ) : null}
            {onDelete ? (
              <button
                type="button"
                className="icon-btn task-action task-action--delete"
                onClick={() => onDelete(task)}
                aria-label={`Delete ${task.title}`}
                title="Delete task"
                disabled={isBusy}
              >
                <Trash2 size={16} aria-hidden="true" />
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
    </article>
  );
}

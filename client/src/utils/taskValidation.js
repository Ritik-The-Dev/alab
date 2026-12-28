const STATUSES = ['todo', 'in_progress', 'done'];
const PRIORITIES = ['low', 'medium', 'high'];
const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export const EMPTY_TASK_VALUES = Object.freeze({
  title: '',
  description: '',
  status: 'todo',
  priority: 'medium',
  dueDate: '',
});

export function taskToFormValues(task) {
  return {
    title: task.title,
    description: task.description ?? '',
    status: task.status,
    priority: task.priority,
    dueDate: task.dueDate,
  };
}

function isValidDateOnly(value) {
  if (!DATE_ONLY_PATTERN.test(value)) return false;

  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

/**
 * Mirrors the API's validation messages so users see the same clear guidance
 * before a request is sent.
 */
export function validateTask(values) {
  const errors = {};
  const title = values.title.trim();
  const description = values.description.trim();

  if (!title) {
    errors.title = 'Title is required.';
  } else if (title.length > 100) {
    errors.title = 'Title must be between 1 and 100 characters.';
  }

  if (description.length > 2000) {
    errors.description = 'Description cannot exceed 2000 characters.';
  }

  if (!STATUSES.includes(values.status)) {
    errors.status = 'Status must be one of: todo, in_progress, done.';
  }

  if (!PRIORITIES.includes(values.priority)) {
    errors.priority = 'Priority must be one of: low, medium, high.';
  }

  if (!values.dueDate) {
    errors.dueDate = 'Due date is required.';
  } else if (!isValidDateOnly(values.dueDate)) {
    errors.dueDate = 'Due date must be a valid date in YYYY-MM-DD format.';
  }

  return errors;
}

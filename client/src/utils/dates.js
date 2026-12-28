const DAY_IN_MS = 24 * 60 * 60 * 1000;

function parseDateOnly(value) {
  const [year, month, day] = String(value).split('-').map(Number);
  return new Date(year, month - 1, day);
}

function startOfToday() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

export function getTodayDateValue() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

function formatDate(date, includeYear) {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    ...(includeYear ? { year: 'numeric' } : {}),
  }).format(date);
}

/**
 * Turns a stored YYYY-MM-DD due date into a short, human-friendly label.
 * Completed tasks are never shown as overdue.
 */
export function getDueDateMeta(dueDate, status) {
  const due = parseDateOnly(dueDate);
  const today = startOfToday();
  const currentYear = today.getFullYear();
  const shortDate = formatDate(due, due.getFullYear() !== currentYear);
  const fullDate = formatDate(due, true);

  if (status === 'done') {
    return { label: `Due ${shortDate}`, title: `Due ${fullDate}`, tone: 'done' };
  }

  const dayDifference = Math.round((due.getTime() - today.getTime()) / DAY_IN_MS);

  if (dayDifference < 0) {
    return { label: `Overdue · ${shortDate}`, title: `Was due ${fullDate}`, tone: 'overdue' };
  }
  if (dayDifference === 0) {
    return { label: 'Due today', title: `Due ${fullDate}`, tone: 'today' };
  }
  if (dayDifference === 1) {
    return { label: 'Due tomorrow', title: `Due ${fullDate}`, tone: 'soon' };
  }

  return { label: `Due ${shortDate}`, title: `Due ${fullDate}`, tone: 'normal' };
}

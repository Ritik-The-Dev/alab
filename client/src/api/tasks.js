import { apiRequest } from './client.js';

export const PAGE_SIZE = 6;

export const STATUS_OPTIONS = Object.freeze([
  { value: 'todo', label: 'To do' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'done', label: 'Done' },
]);

export const PRIORITY_OPTIONS = Object.freeze([
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
]);

export const SORT_OPTIONS = Object.freeze([
  { value: 'asc', label: 'Due date: earliest first' },
  { value: 'desc', label: 'Due date: latest first' },
]);

const STATUS_LABELS = Object.fromEntries(STATUS_OPTIONS.map(({ value, label }) => [value, label]));
const PRIORITY_LABELS = Object.fromEntries(
  PRIORITY_OPTIONS.map(({ value, label }) => [value, label]),
);

export function getStatusLabel(status) {
  return STATUS_LABELS[status] ?? status;
}

export function getPriorityLabel(priority) {
  return PRIORITY_LABELS[priority] ?? priority;
}

export function buildTaskQuery({
  search = '',
  status = '',
  priority = '',
  order = 'asc',
  page = 1,
  limit = PAGE_SIZE,
}) {
  const params = new URLSearchParams();

  if (search.trim()) params.set('search', search.trim());
  if (status) params.set('status', status);
  if (priority) params.set('priority', priority);
  params.set('order', order);
  params.set('page', String(page));
  params.set('limit', String(limit));

  return params.toString();
}

export function fetchTasks(token, query, signal) {
  return apiRequest(`/tasks?${buildTaskQuery(query)}`, { token, signal });
}

export function fetchTaskSummary(token, signal) {
  return apiRequest('/tasks/summary', { token, signal });
}

export function createTask(token, payload) {
  return apiRequest('/tasks', { method: 'POST', token, body: payload });
}

export function updateTask(token, taskId, payload) {
  return apiRequest(`/tasks/${taskId}`, { method: 'PATCH', token, body: payload });
}

export function deleteTask(token, taskId) {
  return apiRequest(`/tasks/${taskId}`, { method: 'DELETE', token });
}

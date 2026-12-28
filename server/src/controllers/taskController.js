import { serializeTask, Task, TASK_STATUSES } from '../models/Task.js';
import { ApiError } from '../utils/ApiError.js';

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 10;

function parseDueDate(value) {
  // `value` has already been validated as a real YYYY-MM-DD calendar date.
  return new Date(`${value}T00:00:00.000Z`);
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function createTask(req, res) {
  const {
    title,
    description = '',
    status = 'todo',
    priority = 'medium',
    dueDate,
  } = req.body;

  const task = await Task.create({
    owner: req.user._id,
    title,
    description,
    status,
    priority,
    dueDate: parseDueDate(dueDate),
  });

  res.status(201).json({
    message: 'Task created successfully.',
    data: serializeTask(task),
  });
}

export async function listTasks(req, res) {
  const page = req.query.page ? Number(req.query.page) : DEFAULT_PAGE;
  const limit = req.query.limit ? Number(req.query.limit) : DEFAULT_LIMIT;
  const order = req.query.order === 'desc' ? 'desc' : 'asc';
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';

  const filter = { owner: req.user._id };

  if (search) {
    // Escape user input so characters like "." or "(" are matched literally (and cannot cause ReDoS).
    filter.title = { $regex: escapeRegex(search), $options: 'i' };
  }
  if (req.query.status) {
    filter.status = req.query.status;
  }
  if (req.query.priority) {
    filter.priority = req.query.priority;
  }

  const sortDirection = order === 'desc' ? -1 : 1;

  const [tasks, total] = await Promise.all([
    Task.find(filter)
      .sort({ dueDate: sortDirection, _id: sortDirection })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Task.countDocuments(filter),
  ]);

  const totalPages = total === 0 ? 0 : Math.ceil(total / limit);

  res.json({
    data: tasks.map(serializeTask),
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1,
    },
  });
}

export async function getTask(req, res) {
  const task = await Task.findOne({ _id: req.params.id, owner: req.user._id }).lean();

  if (!task) {
    throw new ApiError(404, 'Task not found.');
  }

  res.json({ data: serializeTask(task) });
}

export async function updateTask(req, res) {
  // Owner scoping means another user's task looks exactly like a missing task (404).
  const task = await Task.findOne({ _id: req.params.id, owner: req.user._id });

  if (!task) {
    throw new ApiError(404, 'Task not found.');
  }

  for (const field of ['title', 'description', 'status', 'priority', 'dueDate']) {
    if (!Object.hasOwn(req.body, field)) continue;
    task[field] = field === 'dueDate' ? parseDueDate(req.body[field]) : req.body[field];
  }

  await task.save();

  res.json({
    message: 'Task updated successfully.',
    data: serializeTask(task),
  });
}

export async function deleteTask(req, res) {
  const task = await Task.findOneAndDelete({ _id: req.params.id, owner: req.user._id });

  if (!task) {
    throw new ApiError(404, 'Task not found.');
  }

  res.json({ message: 'Task deleted successfully.' });
}

export async function getTaskSummary(req, res) {
  const rows = await Task.aggregate([
    { $match: { owner: req.user._id } },
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);

  const counts = Object.fromEntries(TASK_STATUSES.map((status) => [status, 0]));

  for (const row of rows) {
    if (Object.hasOwn(counts, row._id)) {
      counts[row._id] = row.count;
    }
  }

  const total = TASK_STATUSES.reduce((sum, status) => sum + counts[status], 0);

  res.json({ data: { ...counts, total } });
}

import mongoose from 'mongoose';

export const TASK_STATUSES = Object.freeze(['todo', 'in_progress', 'done']);
export const TASK_PRIORITIES = Object.freeze(['low', 'medium', 'high']);

const taskSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Task owner is required.'],
    },
    title: {
      type: String,
      required: [true, 'Title is required.'],
      trim: true,
      minlength: [1, 'Title cannot be empty.'],
      maxlength: [100, 'Title cannot exceed 100 characters.'],
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: [2000, 'Description cannot exceed 2000 characters.'],
    },
    status: {
      type: String,
      enum: { values: TASK_STATUSES, message: 'Status must be one of: todo, in_progress, done.' },
      default: 'todo',
    },
    priority: {
      type: String,
      enum: { values: TASK_PRIORITIES, message: 'Priority must be one of: low, medium, high.' },
      default: 'medium',
    },
    dueDate: {
      type: Date,
      required: [true, 'Due date is required.'],
    },
  },
  { timestamps: true },
);

// Supports owner-scoped lists filtered by status/priority and sorted by due date,
// as well as the per-status aggregation (owner is the prefix of both indexes).
taskSchema.index(
  { owner: 1, status: 1, priority: 1, dueDate: 1, _id: 1 },
  { name: 'owner_status_priority_dueDate' },
);

// Supports the default owner-scoped list sorted by due date without an in-memory sort.
taskSchema.index({ owner: 1, dueDate: 1, _id: 1 }, { name: 'owner_dueDate' });

/**
 * Shapes a task document for API responses. The owner is intentionally omitted
 * because clients only ever see their own tasks.
 */
export function serializeTask(task) {
  const source = typeof task.toObject === 'function' ? task.toObject() : task;

  return {
    id: source._id.toString(),
    title: source.title,
    description: source.description ?? '',
    status: source.status,
    priority: source.priority,
    dueDate: source.dueDate.toISOString().slice(0, 10),
    createdAt: source.createdAt,
    updatedAt: source.updatedAt,
  };
}

export const Task = mongoose.model('Task', taskSchema);

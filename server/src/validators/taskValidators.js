import { body, param, query } from 'express-validator';

import { TASK_PRIORITIES, TASK_STATUSES } from '../models/Task.js';
import { rejectUnknownFields } from './shared.js';

const TITLE_MAX_LENGTH = 100;
const DESCRIPTION_MAX_LENGTH = 2000;
const SEARCH_MAX_LENGTH = 100;
const TASK_BODY_FIELDS = ['title', 'description', 'status', 'priority', 'dueDate'];
const TASK_QUERY_FIELDS = ['search', 'status', 'priority', 'order', 'page', 'limit'];
const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function isValidDateOnly(value) {
  if (typeof value !== 'string' || !DATE_ONLY_PATTERN.test(value)) return false;

  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function titleRule({ optional }) {
  let chain = body('title');
  if (optional) chain = chain.optional();

  return chain
    .exists({ values: 'falsy' })
    .withMessage('Title is required.')
    .bail()
    .isString()
    .withMessage('Title must be text.')
    .bail()
    .trim()
    .isLength({ min: 1, max: TITLE_MAX_LENGTH })
    .withMessage(`Title must be between 1 and ${TITLE_MAX_LENGTH} characters.`);
}

function descriptionRule({ optional }) {
  let chain = body('description');
  if (optional) chain = chain.optional();

  return chain
    .isString()
    .withMessage('Description must be text.')
    .bail()
    .trim()
    .isLength({ max: DESCRIPTION_MAX_LENGTH })
    .withMessage(`Description cannot exceed ${DESCRIPTION_MAX_LENGTH} characters.`);
}

function statusRule({ optional }) {
  let chain = body('status');
  if (optional) chain = chain.optional();

  return chain
    .isString()
    .withMessage('Status must be text.')
    .bail()
    .isIn(TASK_STATUSES)
    .withMessage(`Status must be one of: ${TASK_STATUSES.join(', ')}.`);
}

function priorityRule({ optional }) {
  let chain = body('priority');
  if (optional) chain = chain.optional();

  return chain
    .isString()
    .withMessage('Priority must be text.')
    .bail()
    .isIn(TASK_PRIORITIES)
    .withMessage(`Priority must be one of: ${TASK_PRIORITIES.join(', ')}.`);
}

function dueDateRule({ optional }) {
  let chain = body('dueDate');
  if (optional) chain = chain.optional();

  return chain
    .exists({ values: 'falsy' })
    .withMessage('Due date is required.')
    .bail()
    .isString()
    .withMessage('Due date must be a date in YYYY-MM-DD format.')
    .bail()
    .custom((value) => {
      if (!isValidDateOnly(value)) {
        throw new Error('Due date must be a valid date in YYYY-MM-DD format.');
      }
      return true;
    });
}

export const createTaskRules = [
  body().custom(rejectUnknownFields(TASK_BODY_FIELDS)),
  titleRule({ optional: false }),
  descriptionRule({ optional: true }),
  statusRule({ optional: true }),
  priorityRule({ optional: true }),
  dueDateRule({ optional: false }),
];

export const updateTaskRules = [
  body().custom((value) => {
    if (value === undefined) {
      throw new Error('Provide at least one field to update.');
    }
    // Null, arrays and other non-objects get a clearer message from rejectUnknownFields.
    if (value === null || typeof value !== 'object' || Array.isArray(value)) return true;
    if (Object.keys(value).length === 0) {
      throw new Error('Provide at least one field to update.');
    }
    return true;
  }),
  body().custom(rejectUnknownFields(TASK_BODY_FIELDS)),
  titleRule({ optional: true }),
  descriptionRule({ optional: true }),
  statusRule({ optional: true }),
  priorityRule({ optional: true }),
  dueDateRule({ optional: true }),
];

export const taskIdRule = param('id').isMongoId().withMessage('Task id must be a valid MongoDB id.');

export const listTasksRules = [
  query().custom(rejectUnknownFields(TASK_QUERY_FIELDS)),
  query('search')
    .optional({ values: 'falsy' })
    .isString()
    .withMessage('Search must be text.')
    .bail()
    .trim()
    .isLength({ max: SEARCH_MAX_LENGTH })
    .withMessage(`Search cannot exceed ${SEARCH_MAX_LENGTH} characters.`),
  query('status')
    .optional({ values: 'falsy' })
    .isString()
    .withMessage('Status filter must be text.')
    .bail()
    .isIn(TASK_STATUSES)
    .withMessage(`Status filter must be one of: ${TASK_STATUSES.join(', ')}.`),
  query('priority')
    .optional({ values: 'falsy' })
    .isString()
    .withMessage('Priority filter must be text.')
    .bail()
    .isIn(TASK_PRIORITIES)
    .withMessage(`Priority filter must be one of: ${TASK_PRIORITIES.join(', ')}.`),
  query('order')
    .optional({ values: 'falsy' })
    .isString()
    .withMessage('Sort order must be text.')
    .bail()
    .isIn(['asc', 'desc'])
    .withMessage('Sort order must be either asc or desc.'),
  query('page')
    .optional({ values: 'falsy' })
    .isString()
    .withMessage('Page must be a positive integer.')
    .bail()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer.'),
  query('limit')
    .optional({ values: 'falsy' })
    .isString()
    .withMessage('Limit must be an integer between 1 and 100.')
    .bail()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be an integer between 1 and 100.'),
];

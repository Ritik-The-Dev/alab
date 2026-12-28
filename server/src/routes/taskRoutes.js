import { Router } from 'express';

import {
  createTask,
  deleteTask,
  getTask,
  getTaskSummary,
  listTasks,
  updateTask,
} from '../controllers/taskController.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createTaskRules,
  listTasksRules,
  taskIdRule,
  updateTaskRules,
} from '../validators/taskValidators.js';

const router = Router();

// Every task endpoint requires a valid JWT; controllers scope queries to req.user._id.
router.use(requireAuth);

// `/summary` must be registered before `/:id` so "summary" is not treated as an id.
router.get('/summary', getTaskSummary);

router
  .route('/')
  .get(listTasksRules, validate, listTasks)
  .post(createTaskRules, validate, createTask);

router
  .route('/:id')
  .get(taskIdRule, validate, getTask)
  .patch(taskIdRule, updateTaskRules, validate, updateTask)
  .delete(taskIdRule, validate, deleteTask);

export default router;

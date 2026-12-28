import { Router } from 'express';

import {
  createTask,
  deleteTask,
  getTask,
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

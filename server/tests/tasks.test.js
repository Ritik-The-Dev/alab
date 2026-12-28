import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, it } from 'node:test';

import { createTestContext, fieldErrors, registerUser } from './helpers/testContext.js';

const bearer = (token) => ({ Authorization: `Bearer ${token}` });

function sampleTask(overrides = {}) {
  return {
    title: 'Write project proposal',
    description: 'Draft the scope and timeline for the new project.',
    status: 'todo',
    priority: 'high',
    dueDate: '2026-12-31',
    ...overrides,
  };
}

const QUERY_FIXTURES = [
  { title: 'Write project proposal', status: 'todo', priority: 'high', dueDate: '2026-01-05' },
  { title: 'Write unit tests', status: 'in_progress', priority: 'medium', dueDate: '2026-01-10' },
  { title: 'Review pull request', status: 'done', priority: 'low', dueDate: '2026-01-15' },
  { title: 'Fix login bug (urgent)', status: 'todo', priority: 'high', dueDate: '2026-01-20' },
  { title: 'Prepare demo', status: 'in_progress', priority: 'high', dueDate: '2026-01-25' },
  { title: 'Update documentation', status: 'todo', priority: 'medium', dueDate: '2026-01-30' },
  { title: 'Plan sprint', status: 'done', priority: 'high', dueDate: '2026-02-05' },
  { title: 'Refactor API', status: 'in_progress', priority: 'low', dueDate: '2026-02-10' },
  { title: 'Deploy release', status: 'todo', priority: 'high', dueDate: '2026-02-15' },
  { title: 'Team retro', status: 'done', priority: 'medium', dueDate: '2026-02-20' },
  { title: 'Archive old tickets', status: 'todo', priority: 'low', dueDate: '2026-02-25' },
];

describe('Tasks API', () => {
  let ctx;
  let Task;
  let userA;
  let userB;

  async function createAccount(overrides = {}) {
    const response = await registerUser(ctx.api, overrides);
    assert.equal(response.status, 201, `expected registration to succeed: ${JSON.stringify(response.body)}`);
    return { token: response.body.data.token, ...response.body.data.user };
  }

  function seedTasks(tasks, owner = userA) {
    return Task.insertMany(
      tasks.map((task) => ({
        ...task,
        owner: owner.id,
        dueDate: new Date(`${task.dueDate}T00:00:00.000Z`),
      })),
    );
  }

  before(async () => {
    ctx = await createTestContext();
    ({ Task } = await import('../src/models/Task.js'));
    await Task.init();
  });

  after(async () => {
    await ctx.close();
  });

  beforeEach(async () => {
    await ctx.clear();
    userA = await createAccount();
    userB = await createAccount({ name: 'Rahul Sharma', email: 'rahul@example.com' });
  });

  describe('POST /api/tasks', () => {
    it('requires authentication', async () => {
      const response = await ctx.api.post('/api/tasks').send(sampleTask());

      assert.equal(response.status, 401);
      assert.equal(response.body.message, 'Authentication required. Please log in.');
    });

    it('creates a task owned by the signed-in user and applies defaults', async () => {
      const response = await ctx.api
        .post('/api/tasks')
        .set(bearer(userA.token))
        .send({ title: '  Write project proposal  ', dueDate: '2026-12-31' });

      assert.equal(response.status, 201);
      assert.equal(response.body.message, 'Task created successfully.');
      assert.deepEqual(Object.keys(response.body.data).sort(), [
        'createdAt',
        'description',
        'dueDate',
        'id',
        'priority',
        'status',
        'title',
        'updatedAt',
      ]);
      assert.equal(response.body.data.title, 'Write project proposal');
      assert.equal(response.body.data.description, '');
      assert.equal(response.body.data.status, 'todo');
      assert.equal(response.body.data.priority, 'medium');
      assert.equal(response.body.data.dueDate, '2026-12-31');
      assert.equal(response.body.data.owner, undefined);

      const saved = await Task.findById(response.body.data.id);
      assert.equal(saved.owner.toString(), userA.id);
      assert.equal(saved.dueDate.toISOString(), '2026-12-31T00:00:00.000Z');
    });

    it('accepts all task fields', async () => {
      const response = await ctx.api.post('/api/tasks').set(bearer(userA.token)).send(sampleTask());

      assert.equal(response.status, 201);
      assert.equal(response.body.data.description, sampleTask().description);
      assert.equal(response.body.data.status, 'todo');
      assert.equal(response.body.data.priority, 'high');
    });

    it('returns field-level validation errors for invalid input', async () => {
      const missing = await ctx.api.post('/api/tasks').set(bearer(userA.token)).send({});
      assert.equal(missing.status, 400);
      assert.equal(fieldErrors(missing).title, 'Title is required.');
      assert.equal(fieldErrors(missing).dueDate, 'Due date is required.');

      const invalid = await ctx.api.post('/api/tasks').set(bearer(userA.token)).send({
        title: 'x'.repeat(101),
        description: 'd'.repeat(2001),
        status: 'blocked',
        priority: 'urgent',
        dueDate: '2026-02-30',
      });
      assert.equal(invalid.status, 400);
      assert.equal(fieldErrors(invalid).title, 'Title must be between 1 and 100 characters.');
      assert.equal(fieldErrors(invalid).description, 'Description cannot exceed 2000 characters.');
      assert.equal(fieldErrors(invalid).status, 'Status must be one of: todo, in_progress, done.');
      assert.equal(fieldErrors(invalid).priority, 'Priority must be one of: low, medium, high.');
      assert.equal(fieldErrors(invalid).dueDate, 'Due date must be a valid date in YYYY-MM-DD format.');

      const badType = await ctx.api
        .post('/api/tasks')
        .set(bearer(userA.token))
        .send({ title: 123, dueDate: 20261231, status: null });
      assert.equal(badType.status, 400);
      assert.equal(fieldErrors(badType).title, 'Title must be text.');
      assert.equal(fieldErrors(badType).dueDate, 'Due date must be a date in YYYY-MM-DD format.');
      assert.equal(fieldErrors(badType).status, 'Status must be text.');

      assert.equal(await Task.countDocuments(), 0);
    });

    it('rejects attempts to set server-managed fields such as owner', async () => {
      const response = await ctx.api
        .post('/api/tasks')
        .set(bearer(userA.token))
        .send({ ...sampleTask(), owner: userB.id });

      assert.equal(response.status, 400);
      assert.equal(fieldErrors(response).body, 'Unknown field: owner.');
      assert.equal(await Task.countDocuments(), 0);
    });
  });

  describe('GET /api/tasks/:id', () => {
    it('returns a task that belongs to the signed-in user', async () => {
      const created = await ctx.api.post('/api/tasks').set(bearer(userA.token)).send(sampleTask());

      const response = await ctx.api.get(`/api/tasks/${created.body.data.id}`).set(bearer(userA.token));

      assert.equal(response.status, 200);
      assert.deepEqual(response.body.data, created.body.data);
    });

    it("returns 404 when reading another user's task", async () => {
      const created = await ctx.api.post('/api/tasks').set(bearer(userA.token)).send(sampleTask());

      const response = await ctx.api.get(`/api/tasks/${created.body.data.id}`).set(bearer(userB.token));

      assert.equal(response.status, 404);
      assert.equal(response.body.message, 'Task not found.');
    });

    it('returns 400 for a malformed task id', async () => {
      const response = await ctx.api.get('/api/tasks/not-an-object-id').set(bearer(userA.token));

      assert.equal(response.status, 400);
      assert.equal(fieldErrors(response).id, 'Task id must be a valid MongoDB id.');
    });
  });

  describe('PATCH /api/tasks/:id', () => {
    it('updates only the fields that were sent', async () => {
      const created = await ctx.api.post('/api/tasks').set(bearer(userA.token)).send(sampleTask());

      const response = await ctx.api
        .patch(`/api/tasks/${created.body.data.id}`)
        .set(bearer(userA.token))
        .send({ status: 'done', title: '  Submit project proposal  ' });

      assert.equal(response.status, 200);
      assert.equal(response.body.message, 'Task updated successfully.');
      assert.equal(response.body.data.status, 'done');
      assert.equal(response.body.data.title, 'Submit project proposal');
      assert.equal(response.body.data.description, sampleTask().description);
      assert.equal(response.body.data.dueDate, '2026-12-31');
      assert.equal(response.body.data.priority, 'high');

      const saved = await Task.findById(created.body.data.id);
      assert.equal(saved.status, 'done');
      assert.equal(saved.owner.toString(), userA.id);
    });

    it('can update the due date and clear the description', async () => {
      const created = await ctx.api.post('/api/tasks').set(bearer(userA.token)).send(sampleTask());

      const response = await ctx.api
        .patch(`/api/tasks/${created.body.data.id}`)
        .set(bearer(userA.token))
        .send({ dueDate: '2027-01-15', description: '', priority: 'low' });

      assert.equal(response.status, 200);
      assert.equal(response.body.data.dueDate, '2027-01-15');
      assert.equal(response.body.data.description, '');
      assert.equal(response.body.data.priority, 'low');
    });

    it('validates the update payload', async () => {
      const created = await ctx.api.post('/api/tasks').set(bearer(userA.token)).send(sampleTask());
      const url = `/api/tasks/${created.body.data.id}`;

      const empty = await ctx.api.patch(url).set(bearer(userA.token)).send({});
      assert.equal(empty.status, 400);
      assert.equal(fieldErrors(empty).body, 'Provide at least one field to update.');

      const invalid = await ctx.api.patch(url).set(bearer(userA.token)).send({
        title: '',
        status: 'blocked',
        dueDate: '15-01-2027',
      });
      assert.equal(invalid.status, 400);
      assert.equal(fieldErrors(invalid).title, 'Title is required.');
      assert.equal(fieldErrors(invalid).status, 'Status must be one of: todo, in_progress, done.');
      assert.equal(fieldErrors(invalid).dueDate, 'Due date must be a valid date in YYYY-MM-DD format.');

      const unknown = await ctx.api.patch(url).set(bearer(userA.token)).send({ owner: userB.id });
      assert.equal(unknown.status, 400);
      assert.equal(fieldErrors(unknown).body, 'Unknown field: owner.');

      const unchanged = await Task.findById(created.body.data.id);
      assert.equal(unchanged.title, sampleTask().title);
      assert.equal(unchanged.status, 'todo');
      assert.equal(unchanged.owner.toString(), userA.id);
    });

    it("returns 404 and leaves the task untouched when updating another user's task", async () => {
      const created = await ctx.api.post('/api/tasks').set(bearer(userA.token)).send(sampleTask());

      const response = await ctx.api
        .patch(`/api/tasks/${created.body.data.id}`)
        .set(bearer(userB.token))
        .send({ status: 'done' });

      assert.equal(response.status, 404);
      assert.equal(response.body.message, 'Task not found.');
      const unchanged = await Task.findById(created.body.data.id);
      assert.equal(unchanged.status, 'todo');
      assert.equal(unchanged.owner.toString(), userA.id);
    });
  });

  describe('DELETE /api/tasks/:id', () => {
    it('deletes a task owned by the signed-in user', async () => {
      const created = await ctx.api.post('/api/tasks').set(bearer(userA.token)).send(sampleTask());
      const url = `/api/tasks/${created.body.data.id}`;

      const response = await ctx.api.delete(url).set(bearer(userA.token));

      assert.equal(response.status, 200);
      assert.equal(response.body.message, 'Task deleted successfully.');
      assert.equal(await Task.countDocuments(), 0);

      const secondDelete = await ctx.api.delete(url).set(bearer(userA.token));
      assert.equal(secondDelete.status, 404);
      assert.equal(secondDelete.body.message, 'Task not found.');
    });

    it("returns 404 and keeps the task when deleting another user's task", async () => {
      const created = await ctx.api.post('/api/tasks').set(bearer(userA.token)).send(sampleTask());

      const response = await ctx.api.delete(`/api/tasks/${created.body.data.id}`).set(bearer(userB.token));

      assert.equal(response.status, 404);
      assert.equal(response.body.message, 'Task not found.');
      assert.equal(await Task.countDocuments(), 1);
    });
  });

  describe('GET /api/tasks (search, filter, sort, pagination)', () => {
    let docs;

    beforeEach(async () => {
      docs = await seedTasks(QUERY_FIXTURES);
      // Another user's tasks must never appear in userA's results.
      await seedTasks(
        [
          { title: 'Write private notes', status: 'todo', priority: 'high', dueDate: '2026-01-01' },
          { title: 'Secret launch plan', status: 'done', priority: 'low', dueDate: '2026-03-01' },
        ],
        userB,
      );
    });

    const titles = (response) => response.body.data.map((task) => task.title);

    it('returns only the signed-in user\'s tasks with pagination metadata', async () => {
      const response = await ctx.api.get('/api/tasks').set(bearer(userA.token));

      assert.equal(response.status, 200);
      assert.equal(response.body.data.length, 10);
      assert.deepEqual(response.body.pagination, {
        page: 1,
        limit: 10,
        total: 11,
        totalPages: 2,
        hasNextPage: true,
        hasPreviousPage: false,
      });
      assert.equal(response.body.data.some((task) => task.title.includes('private')), false);
      assert.equal(response.body.data.some((task) => task.owner), false);
    });

    it('searches titles case-insensitively and only within the user\'s tasks', async () => {
      const response = await ctx.api.get('/api/tasks').query({ search: 'WRITE' }).set(bearer(userA.token));

      assert.equal(response.status, 200);
      assert.deepEqual(titles(response), ['Write project proposal', 'Write unit tests']);
      assert.equal(response.body.pagination.total, 2);
    });

    it('treats regex characters in search as literal text', async () => {
      await seedTasks([
        { title: 'Fix [urgent] (login) issue', status: 'todo', priority: 'high', dueDate: '2026-03-05' },
      ]);

      const literal = await ctx.api.get('/api/tasks').query({ search: '[urgent]' }).set(bearer(userA.token));
      assert.deepEqual(titles(literal), ['Fix [urgent] (login) issue']);

      const wildcard = await ctx.api.get('/api/tasks').query({ search: '.*' }).set(bearer(userA.token));
      assert.equal(wildcard.status, 200);
      assert.equal(wildcard.body.pagination.total, 0);
    });

    it('filters by status and priority individually and together', async () => {
      const todo = await ctx.api.get('/api/tasks').query({ status: 'todo', limit: 50 }).set(bearer(userA.token));
      assert.equal(todo.body.pagination.total, 5);

      const low = await ctx.api.get('/api/tasks').query({ priority: 'low', limit: 50 }).set(bearer(userA.token));
      assert.equal(low.body.pagination.total, 3);

      const combined = await ctx.api
        .get('/api/tasks')
        .query({ status: 'todo', priority: 'high' })
        .set(bearer(userA.token));
      assert.deepEqual(titles(combined), ['Write project proposal', 'Fix login bug (urgent)', 'Deploy release']);

      const withSearch = await ctx.api
        .get('/api/tasks')
        .query({ search: 'team', status: 'done', priority: 'medium' })
        .set(bearer(userA.token));
      assert.deepEqual(titles(withSearch), ['Team retro']);
    });

    it('sorts by due date in ascending order by default and supports descending order', async () => {
      const ascending = await ctx.api.get('/api/tasks').query({ limit: 50 }).set(bearer(userA.token));
      const ascendingDates = ascending.body.data.map((task) => task.dueDate);
      assert.deepEqual(ascendingDates, [...ascendingDates].sort());
      assert.equal(titles(ascending)[0], 'Write project proposal');
      assert.equal(titles(ascending).at(-1), 'Archive old tickets');

      const descending = await ctx.api
        .get('/api/tasks')
        .query({ limit: 50, order: 'desc' })
        .set(bearer(userA.token));
      const descendingDates = descending.body.data.map((task) => task.dueDate);
      assert.deepEqual(descendingDates, [...descendingDates].sort().reverse());
      assert.equal(titles(descending)[0], 'Archive old tickets');
      assert.equal(titles(descending).at(-1), 'Write project proposal');
    });

    it('paginates sorted results without duplicates or gaps', async () => {
      const page1 = await ctx.api.get('/api/tasks').query({ page: 1, limit: 4 }).set(bearer(userA.token));
      const page2 = await ctx.api.get('/api/tasks').query({ page: 2, limit: 4 }).set(bearer(userA.token));
      const page3 = await ctx.api.get('/api/tasks').query({ page: 3, limit: 4 }).set(bearer(userA.token));

      assert.deepEqual(page1.body.pagination, {
        page: 1,
        limit: 4,
        total: 11,
        totalPages: 3,
        hasNextPage: true,
        hasPreviousPage: false,
      });
      assert.equal(page1.body.data.length, 4);
      assert.equal(page2.body.data.length, 4);
      assert.equal(page3.body.data.length, 3);
      assert.equal(page2.body.pagination.hasPreviousPage, true);
      assert.equal(page3.body.pagination.hasNextPage, false);

      const pagedTitles = [...page1.body.data, ...page2.body.data, ...page3.body.data].map((task) => task.title);
      assert.equal(new Set(pagedTitles).size, 11);

      const full = await ctx.api.get('/api/tasks').query({ limit: 50 }).set(bearer(userA.token));
      assert.deepEqual(pagedTitles, titles(full));
    });

    it('returns an empty page for an out-of-range page number', async () => {
      const response = await ctx.api.get('/api/tasks').query({ page: 99, limit: 5 }).set(bearer(userA.token));

      assert.equal(response.status, 200);
      assert.deepEqual(response.body.data, []);
      assert.deepEqual(response.body.pagination, {
        page: 99,
        limit: 5,
        total: 11,
        totalPages: 3,
        hasNextPage: false,
        hasPreviousPage: true,
      });
    });

    it('combines search, filters, sort and pagination', async () => {
      const response = await ctx.api
        .get('/api/tasks')
        .query({ status: 'todo', priority: 'high', search: 'e', order: 'desc', page: 1, limit: 2 })
        .set(bearer(userA.token));

      assert.equal(response.status, 200);
      assert.equal(response.body.data.length, 2);
      // All todo + high tasks contain "e"; descending due date: Deploy release (Feb 15), Fix login bug (Jan 20)
      assert.deepEqual(titles(response), ['Deploy release', 'Fix login bug (urgent)']);
      assert.equal(response.body.pagination.total, 3);
    });

    it('validates query parameters and rejects unknown ones', async () => {
      const cases = [
        [{ status: 'blocked' }, 'Status filter must be one of: todo, in_progress, done.'],
        [{ priority: 'urgent' }, 'Priority filter must be one of: low, medium, high.'],
        [{ order: 'sideways' }, 'Sort order must be either asc or desc.'],
        [{ page: '0' }, 'Page must be a positive integer.'],
        [{ page: 'abc' }, 'Page must be a positive integer.'],
        [{ limit: '101' }, 'Limit must be an integer between 1 and 100.'],
        [{ limit: '0' }, 'Limit must be an integer between 1 and 100.'],
      ];

      for (const [query, expectedMessage] of cases) {
        const response = await ctx.api.get('/api/tasks').query(query).set(bearer(userA.token));
        assert.equal(response.status, 400, `expected 400 for ${JSON.stringify(query)}`);
        const errors = response.body.errors.map((error) => error.message);
        assert.ok(errors.includes(expectedMessage), `expected "${expectedMessage}" for ${JSON.stringify(query)}, got ${JSON.stringify(errors)}`);
      }

      const unknown = await ctx.api.get('/api/tasks').query({ sortBy: 'title' }).set(bearer(userA.token));
      assert.equal(unknown.status, 400);
      assert.equal(fieldErrors(unknown).query, 'Unknown field: sortBy.');

      const empty = await ctx.api.get('/api/tasks').query({ search: '', status: '', page: '', limit: '' }).set(bearer(userA.token));
      assert.equal(empty.status, 200);
      assert.equal(empty.body.pagination.total, 11);
      assert.ok(docs.length === 11);
    });
  });

  describe('GET /api/tasks/summary', () => {
    it('requires authentication', async () => {
      const response = await ctx.api.get('/api/tasks/summary');

      assert.equal(response.status, 401);
      assert.equal(response.body.message, 'Authentication required. Please log in.');
    });

    it('returns zero counts when the user has no tasks', async () => {
      const response = await ctx.api.get('/api/tasks/summary').set(bearer(userA.token));

      assert.equal(response.status, 200);
      assert.deepEqual(response.body.data, { todo: 0, in_progress: 0, done: 0, total: 0 });
    });

    it('aggregates the signed-in user\'s tasks per status and reflects changes', async () => {
      const created = await ctx.api
        .post('/api/tasks')
        .set(bearer(userA.token))
        .send(sampleTask({ title: 'One' }));
      await seedTasks([
        { title: 'Two', status: 'todo', priority: 'low', dueDate: '2026-11-01' },
        { title: 'Three', status: 'in_progress', priority: 'medium', dueDate: '2026-11-02' },
        { title: 'Four', status: 'done', priority: 'high', dueDate: '2026-11-03' },
      ]);
      await seedTasks([{ title: 'Other user task', status: 'done', priority: 'high', dueDate: '2026-11-04' }], userB);

      const initial = await ctx.api.get('/api/tasks/summary').set(bearer(userA.token));
      assert.equal(initial.status, 200);
      assert.deepEqual(initial.body.data, { todo: 2, in_progress: 1, done: 1, total: 4 });

      const otherUser = await ctx.api.get('/api/tasks/summary').set(bearer(userB.token));
      assert.deepEqual(otherUser.body.data, { todo: 0, in_progress: 0, done: 1, total: 1 });

      await ctx.api
        .patch(`/api/tasks/${created.body.data.id}`)
        .set(bearer(userA.token))
        .send({ status: 'done' });

      const afterUpdate = await ctx.api.get('/api/tasks/summary').set(bearer(userA.token));
      assert.deepEqual(afterUpdate.body.data, { todo: 1, in_progress: 1, done: 2, total: 4 });

      await ctx.api.delete(`/api/tasks/${created.body.data.id}`).set(bearer(userA.token));

      const afterDelete = await ctx.api.get('/api/tasks/summary').set(bearer(userA.token));
      assert.deepEqual(afterDelete.body.data, { todo: 1, in_progress: 1, done: 1, total: 3 });
    });
  });

  describe('Task collection indexes', () => {
    it('creates the owner/due date and owner/status/priority/due date indexes', async () => {
      const indexes = await Task.collection.indexes();
      const byName = Object.fromEntries(indexes.map((index) => [index.name, index.key]));

      assert.deepEqual(byName.owner_dueDate, { owner: 1, dueDate: 1, _id: 1 });
      assert.deepEqual(byName.owner_status_priority_dueDate, {
        owner: 1,
        status: 1,
        priority: 1,
        dueDate: 1,
        _id: 1,
      });
    });
  });
});

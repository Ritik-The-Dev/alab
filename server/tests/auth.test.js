import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, it } from 'node:test';

import jwt from 'jsonwebtoken';

import { createTestContext, fieldErrors, registerUser, TEST_JWT_SECRET, TEST_USER } from './helpers/testContext.js';

describe('Authentication API', () => {
  let ctx;
  let User;

  before(async () => {
    ctx = await createTestContext();
    ({ User } = await import('../src/models/User.js'));
  });

  after(async () => {
    await ctx.close();
  });

  beforeEach(async () => {
    await ctx.clear();
  });

  describe('POST /api/auth/register', () => {
    it('creates an account, returns a JWT and stores a hashed password', async () => {
      const response = await ctx.api.post('/api/auth/register').send({
        name: '  Asha Verma  ',
        email: '  Asha@Example.COM ',
        password: 'StrongPass1',
      });

      assert.equal(response.status, 201);
      assert.equal(response.body.message, 'Account created successfully.');
      assert.ok(response.body.data.token);
      assert.deepEqual(Object.keys(response.body.data.user).sort(), ['createdAt', 'email', 'id', 'name']);
      assert.equal(response.body.data.user.name, 'Asha Verma');
      assert.equal(response.body.data.user.email, 'asha@example.com');

      const storedUser = await User.findOne({ email: 'asha@example.com' }).select('+password');
      assert.ok(storedUser, 'user should be saved in MongoDB');
      assert.notEqual(storedUser.password, 'StrongPass1');
      assert.match(storedUser.password, /^\$2[aby]\$/);
      assert.equal(await storedUser.verifyPassword('StrongPass1'), true);
      assert.equal(await storedUser.verifyPassword('WrongPass1'), false);
    });

    it('rejects a duplicate email regardless of letter case', async () => {
      await registerUser(ctx.api);

      const response = await registerUser(ctx.api, { email: 'ASHA@EXAMPLE.COM', name: 'Another Asha' });

      assert.equal(response.status, 409);
      assert.equal(response.body.message, 'An account with this email already exists.');
      assert.equal(await User.countDocuments(), 1);
    });

    it('returns field-level errors for missing or invalid input', async () => {
      const empty = await ctx.api.post('/api/auth/register').send({});
      assert.equal(empty.status, 400);
      assert.equal(empty.body.message, 'Validation failed. Please check the highlighted fields.');
      assert.deepEqual(fieldErrors(empty), {
        name: 'Name is required.',
        email: 'Email is required.',
        password: 'Password is required.',
      });

      const invalid = await ctx.api.post('/api/auth/register').send({
        name: 'A',
        email: 'not-an-email',
        password: 'short',
      });
      assert.equal(invalid.status, 400);
      assert.equal(fieldErrors(invalid).name, 'Name must be between 2 and 50 characters.');
      assert.equal(fieldErrors(invalid).email, 'Please enter a valid email address.');
      assert.equal(fieldErrors(invalid).password, 'Password must be between 8 and 72 characters.');
    });

    it('requires a password with lower-case, upper-case and numeric characters', async () => {
      const cases = [
        ['lowercase1', 'Password must include an uppercase letter.'],
        ['UPPERCASE1', 'Password must include a lowercase letter.'],
        ['NoNumbersHere', 'Password must include a number.'],
      ];

      for (const [password, expectedMessage] of cases) {
        const response = await registerUser(ctx.api, { password });
        assert.equal(response.status, 400);
        assert.equal(fieldErrors(response).password, expectedMessage);
      }
    });

    it('rejects unknown fields instead of silently ignoring them', async () => {
      const response = await ctx.api.post('/api/auth/register').send({ ...TEST_USER, role: 'admin' });

      assert.equal(response.status, 400);
      assert.equal(fieldErrors(response).body, 'Unknown field: role.');
      assert.equal(await User.countDocuments(), 0);
    });

    it('returns 400 for malformed JSON', async () => {
      const response = await ctx.api
        .post('/api/auth/register')
        .set('Content-Type', 'application/json')
        .send('{"email": "broken"');

      assert.equal(response.status, 400);
      assert.equal(response.body.message, 'Request body contains invalid JSON.');
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await registerUser(ctx.api);
    });

    it('logs in with valid credentials and does not expose the password hash', async () => {
      const response = await ctx.api.post('/api/auth/login').send({
        email: '  ASHA@example.com ',
        password: TEST_USER.password,
      });

      assert.equal(response.status, 200);
      assert.equal(response.body.message, 'Logged in successfully.');
      assert.ok(response.body.data.token);
      assert.equal(response.body.data.user.email, TEST_USER.email);
      assert.equal(response.body.data.user.password, undefined);
    });

    it('returns the same 401 message for a wrong password and an unknown email', async () => {
      const wrongPassword = await ctx.api.post('/api/auth/login').send({
        email: TEST_USER.email,
        password: 'WrongPass1',
      });
      const unknownEmail = await ctx.api.post('/api/auth/login').send({
        email: 'nobody@example.com',
        password: TEST_USER.password,
      });

      assert.equal(wrongPassword.status, 401);
      assert.equal(unknownEmail.status, 401);
      assert.equal(wrongPassword.body.message, 'Invalid email or password.');
      assert.equal(unknownEmail.body.message, 'Invalid email or password.');
      assert.equal(wrongPassword.body.data, undefined);
    });

    it('validates the login payload', async () => {
      const response = await ctx.api.post('/api/auth/login').send({ email: 'nope', password: '' });

      assert.equal(response.status, 400);
      assert.equal(fieldErrors(response).email, 'Please enter a valid email address.');
      assert.equal(fieldErrors(response).password, 'Password is required.');
    });
  });

  describe('GET /api/auth/me', () => {
    it('returns the signed-in user for a valid bearer token', async () => {
      const registration = await registerUser(ctx.api);

      const response = await ctx.api
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${registration.body.data.token}`);

      assert.equal(response.status, 200);
      assert.equal(response.body.data.user.email, TEST_USER.email);
      assert.equal(response.body.data.user.name, TEST_USER.name);
      assert.equal(response.body.data.user.password, undefined);
    });

    it('rejects a missing token', async () => {
      const response = await ctx.api.get('/api/auth/me');

      assert.equal(response.status, 401);
      assert.equal(response.body.message, 'Authentication required. Please log in.');
    });

    it('rejects an invalid token', async () => {
      const response = await ctx.api.get('/api/auth/me').set('Authorization', 'Bearer not-a-real-token');

      assert.equal(response.status, 401);
      assert.equal(response.body.message, 'Invalid authentication token. Please log in again.');
    });

    it('rejects an expired token', async () => {
      const registration = await registerUser(ctx.api);
      const { TOKEN_ISSUER } = await import('../src/utils/token.js');
      const expiredToken = jwt.sign({ sub: registration.body.data.user.id }, TEST_JWT_SECRET, {
        expiresIn: -10,
        issuer: TOKEN_ISSUER,
      });

      const response = await ctx.api.get('/api/auth/me').set('Authorization', `Bearer ${expiredToken}`);

      assert.equal(response.status, 401);
      assert.equal(response.body.message, 'Your session has expired. Please log in again.');
    });

    it('rejects a token whose user no longer exists', async () => {
      const registration = await registerUser(ctx.api);
      await User.deleteMany({});

      const response = await ctx.api
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${registration.body.data.token}`);

      assert.equal(response.status, 401);
      assert.equal(response.body.message, 'The account linked to this session no longer exists.');
    });
  });

  describe('API infrastructure', () => {
    it('reports health status', async () => {
      const response = await ctx.api.get('/api/health');

      assert.equal(response.status, 200);
      assert.deepEqual(response.body, { data: { status: 'ok', database: 'connected' } });
    });

    it('returns a clear 404 for unknown routes', async () => {
      const response = await ctx.api.get('/api/does-not-exist');

      assert.equal(response.status, 404);
      assert.equal(response.body.message, 'Route not found: GET /api/does-not-exist');
    });

    it('allows origins listed in CLIENT_ORIGIN', async () => {
      const response = await ctx.api
        .post('/api/auth/login')
        .set('Origin', 'http://localhost:5173')
        .send({ email: 'nobody@example.com', password: 'WrongPass1' });

      assert.equal(response.status, 401);
      assert.equal(response.headers['access-control-allow-origin'], 'http://localhost:5173');
    });

    it('allows same-origin requests forwarded by the Vercel /api rewrite', async () => {
      const origin = 'https://alab-tracker.vercel.app';
      const response = await ctx.api
        .post('/api/auth/login')
        .set('Origin', origin)
        .set('X-Forwarded-Host', 'alab-tracker.vercel.app')
        .set('X-Forwarded-Proto', 'https')
        .send({ email: 'nobody@example.com', password: 'WrongPass1' });

      assert.equal(response.status, 401);
      assert.equal(response.headers['access-control-allow-origin'], origin);
    });

    it('rejects cross-origin requests that are neither allowlisted nor same-origin', async () => {
      const response = await ctx.api
        .post('/api/auth/login')
        .set('Origin', 'https://evil.example')
        .send({ email: 'nobody@example.com', password: 'WrongPass1' });

      assert.equal(response.status, 403);
      assert.equal(response.body.message, 'This origin is not allowed to access the API.');
      assert.equal(response.headers['access-control-allow-origin'], undefined);
    });
  });
});

import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';

export const TEST_JWT_SECRET = 'test-only-jwt-secret-that-is-at-least-32-characters-long';
export const TEST_USER = Object.freeze({
  name: 'Asha Verma',
  email: 'asha@example.com',
  password: 'StrongPass1',
});

/**
 * Starts a throwaway in-memory MongoDB instance and loads the Express app.
 * Environment variables must be set before importing the app because
 * `config/env.js` validates them when it is first evaluated.
 */
export async function createTestContext() {
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = TEST_JWT_SECRET;
  process.env.JWT_EXPIRES_IN = '1h';
  process.env.CLIENT_ORIGIN = 'http://localhost:5173';

  const mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());

  const { default: app } = await import('../../src/app.js');

  return {
    app,
    api: request(app),
    async clear() {
      const collections = Object.values(mongoose.connection.collections);
      await Promise.all(collections.map((collection) => collection.deleteMany({})));
    },
    async close() {
      await mongoose.disconnect();
      await mongod.stop();
    },
  };
}

export function registerUser(api, overrides = {}) {
  return api
    .post('/api/auth/register')
    .send({ ...TEST_USER, ...overrides });
}

export function fieldErrors(response) {
  return Object.fromEntries((response.body.errors ?? []).map((error) => [error.field, error.message]));
}

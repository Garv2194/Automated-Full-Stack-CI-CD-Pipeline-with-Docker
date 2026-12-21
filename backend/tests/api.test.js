const request = require('supertest');
const os = require('os');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../src/app');

let mongoServer;
let userAToken;
let userBToken;
let taskId;

beforeAll(async () => {
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = 'test_jwt_secret_key';
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri(), { runtimeAdapters: { os } });
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

describe('Health Check', () => {
  it('GET /api/health returns 200 and connected database', async () => {
    const res = await request(app).get('/api/health');
    expect(res.statusCode).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.database).toBe('connected');
  });
});

describe('Authentication API', () => {
  it('registers a new user', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Alice', email: 'alice@example.com', password: 'password123'
    });
    expect(res.statusCode).toBe(201);
    expect(res.body.token).toBeDefined();
    userAToken = res.body.token;
  });

  it('rejects duplicate email registration', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Alice Duplicate', email: 'alice@example.com', password: 'password123'
    });
    expect(res.statusCode).toBe(409);
  });

  it('logs in with valid credentials', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'alice@example.com', password: 'password123'
    });
    expect(res.statusCode).toBe(200);
    expect(res.body.token).toBeDefined();
  });

  it('rejects invalid login credentials', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'alice@example.com', password: 'wrongpassword'
    });
    expect(res.statusCode).toBe(401);
  });

  it('blocks unauthorized profile access', async () => {
    const res = await request(app).get('/api/auth/profile');
    expect(res.statusCode).toBe(401);
  });
});

describe('Tasks API & Cross-User Isolation', () => {
  beforeAll(async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Bob', email: 'bob@example.com', password: 'password123'
    });
    userBToken = res.body.token;
  });

  it('creates a task for User A', async () => {
    const res = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({ title: 'Deploy pipeline', description: 'Configure CI/CD', priority: 'high' });
    expect(res.statusCode).toBe(201);
    taskId = res.body._id;
  });

  it('fetches User A tasks', async () => {
    const res = await request(app)
      .get('/api/tasks')
      .set('Authorization', `Bearer ${userAToken}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.length).toBe(1);
  });

  it('prevents User B from accessing or modifying User A tasks', async () => {
    const getRes = await request(app)
      .get(`/api/tasks/${taskId}`)
      .set('Authorization', `Bearer ${userBToken}`);
    expect(getRes.statusCode).toBe(404);

    const delRes = await request(app)
      .delete(`/api/tasks/${taskId}`)
      .set('Authorization', `Bearer ${userBToken}`);
    expect(delRes.statusCode).toBe(404);
  });

  it('updates task status and deletes task for User A', async () => {
    const patchRes = await request(app)
      .patch(`/api/tasks/${taskId}/status`)
      .set('Authorization', `Bearer ${userAToken}`)
      .send({ status: 'completed' });
    expect(patchRes.statusCode).toBe(200);
    expect(patchRes.body.status).toBe('completed');

    const delRes = await request(app)
      .delete(`/api/tasks/${taskId}`)
      .set('Authorization', `Bearer ${userAToken}`);
    expect(delRes.statusCode).toBe(200);
  });
});
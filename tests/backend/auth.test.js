/**
 * @file auth.test.js
 * @description Backend unit tests for auth endpoints.
 */
const request = require('supertest');
const mongoose = require('mongoose');
const express = require('express');
const jwt = require('jsonwebtoken');

// Setup minimal app for testing
const app = express();
app.use(express.json());

// Mock env
jest.mock('../config/env', () => ({
  JWT_SECRET: 'test-secret',
  JWT_EXPIRES_IN: '1h',
  MONGO_URI: 'mongodb://localhost:27017/land_registry_test',
  PORT: 4001,
  NODE_ENV: 'test',
  PYTHON_SERVICE_URL: 'http://localhost:8001',
  UPLOAD_DIR: './test-uploads',
  MAX_FILE_SIZE_MB: 25,
}));

const User = require('../models/User');
const authController = require('../controllers/authController');
const { authenticate, authorize } = require('../middleware/auth');
const { validateLogin, validateRegister } = require('../utils/validator');

// Mount routes
app.post('/auth/login', validateLogin, authController.login);
app.post('/auth/register', validateRegister, authController.register);
app.get('/auth/me', authenticate, authController.me);

// Test-only protected route
app.get('/test-admin', authenticate, authorize('superadmin'), (req, res) => {
  res.json({ ok: true });
});

beforeAll(async () => {
  await mongoose.connect('mongodb://localhost:27017/land_registry_test');
  await User.deleteMany({});
});

afterAll(async () => {
  await User.deleteMany({});
  await mongoose.disconnect();
});

describe('POST /auth/register', () => {
  it('should register a new citizen', async () => {
    const res = await request(app).post('/auth/register').send({
      email: 'test@example.com',
      password: 'Test@12345',
      name: 'Test User',
    });
    expect(res.status).toBe(201);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.role).toBe('citizen');
    expect(res.body.user.email).toBe('test@example.com');
  });

  it('should reject duplicate email', async () => {
    const res = await request(app).post('/auth/register').send({
      email: 'test@example.com',
      password: 'Test@12345',
      name: 'Duplicate',
    });
    expect(res.status).toBe(409);
  });

  it('should reject short password', async () => {
    const res = await request(app).post('/auth/register').send({
      email: 'short@example.com',
      password: '123',
      name: 'Short',
    });
    expect(res.status).toBe(400);
  });
});

describe('POST /auth/login', () => {
  it('should login citizen directly (no OTP)', async () => {
    const res = await request(app).post('/auth/login').send({
      email: 'test@example.com',
      password: 'Test@12345',
    });
    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.email).toBe('test@example.com');
  });

  it('should reject invalid credentials', async () => {
    const res = await request(app).post('/auth/login').send({
      email: 'test@example.com',
      password: 'WrongPassword',
    });
    expect(res.status).toBe(401);
  });

  it('should require OTP for superadmin', async () => {
    // Create a superadmin
    await User.create({
      email: 'admin@test.com',
      password: 'Admin@12345',
      name: 'Admin',
      role: 'superadmin',
    });

    const res = await request(app).post('/auth/login').send({
      email: 'admin@test.com',
      password: 'Admin@12345',
    });
    expect(res.status).toBe(200);
    expect(res.body.requireOtp).toBe(true);
    expect(res.body.tempToken).toBeDefined();
  });
});

describe('GET /auth/me', () => {
  it('should return user info with valid token', async () => {
    const loginRes = await request(app).post('/auth/login').send({
      email: 'test@example.com',
      password: 'Test@12345',
    });

    const res = await request(app)
      .get('/auth/me')
      .set('Authorization', `Bearer ${loginRes.body.token}`);
    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe('test@example.com');
  });

  it('should reject missing token', async () => {
    const res = await request(app).get('/auth/me');
    expect(res.status).toBe(401);
  });

  it('should reject invalid token', async () => {
    const res = await request(app)
      .get('/auth/me')
      .set('Authorization', 'Bearer invalid-token');
    expect(res.status).toBe(401);
  });
});

describe('Role authorization', () => {
  it('should block citizen from admin route', async () => {
    const loginRes = await request(app).post('/auth/login').send({
      email: 'test@example.com',
      password: 'Test@12345',
    });

    const res = await request(app)
      .get('/test-admin')
      .set('Authorization', `Bearer ${loginRes.body.token}`);
    expect(res.status).toBe(403);
  });
});

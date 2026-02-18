/**
 * @file auth.test.js
 * @description Backend unit tests for authentication (login, register, OTP)
 */
const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../server');
const User = require('../models/User');

const TEST_MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/land_registry_test';

beforeAll(async () => {
  await mongoose.connect(TEST_MONGO_URI);
  await User.deleteMany({});
});

afterAll(async () => {
  await mongoose.connection.close();
});

describe('Auth Endpoints', () => {
  describe('POST /auth/register', () => {
    it('should register a new citizen', async () => {
      const res = await request(app)
        .post('/auth/register')
        .send({
          email: 'test@example.com',
          password: 'TestPass@123',
          name: 'Test Citizen',
        });
      expect(res.statusCode).toBe(201);
      expect(res.body.token).toBeDefined();
      expect(res.body.user.role).toBe('citizen');
    });

    it('should reject duplicate email', async () => {
      const res = await request(app)
        .post('/auth/register')
        .send({
          email: 'test@example.com',
          password: 'TestPass@123',
          name: 'Test Duplicate',
        });
      expect(res.statusCode).toBe(409);
      expect(res.body.error).toContain('already registered');
    });

    it('should reject weak password', async () => {
      const res = await request(app)
        .post('/auth/register')
        .send({
          email: 'test2@example.com',
          password: 'weak',
          name: 'Test User',
        });
      expect(res.statusCode).toBe(400);
    });
  });

  describe('POST /auth/login', () => {
    it('should login citizen without OTP', async () => {
      const res = await request(app)
        .post('/auth/login')
        .send({
          email: 'test@example.com',
          password: 'TestPass@123',
        });
      expect(res.statusCode).toBe(200);
      expect(res.body.token).toBeDefined();
      expect(res.body.requireOtp).toBeUndefined();
    });

    it('should reject invalid credentials', async () => {
      const res = await request(app)
        .post('/auth/login')
        .send({
          email: 'test@example.com',
          password: 'WrongPassword',
        });
      expect(res.statusCode).toBe(401);
    });
  });

  describe('GET /auth/me', () => {
    let token;

    beforeAll(async () => {
      const res = await request(app)
        .post('/auth/login')
        .send({ email: 'test@example.com', password: 'TestPass@123' });
      token = res.body.token;
    });

    it('should return current user', async () => {
      const res = await request(app)
        .get('/auth/me')
        .set('Authorization', `Bearer ${token}`);
      expect(res.statusCode).toBe(200);
      expect(res.body.user.email).toBe('test@example.com');
    });

    it('should reject missing token', async () => {
      const res = await request(app).get('/auth/me');
      expect(res.statusCode).toBe(401);
    });
  });
});

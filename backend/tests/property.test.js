/**
 * @file property.test.js
 * @description Backend unit tests for property operations
 * Note: These tests mock blockchainService to avoid needing a running Hardhat node
 */
const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../server');
const User = require('../models/User');
const Property = require('../models/Property');

const TEST_MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/land_registry_test';

// Mock the blockchain service
jest.mock('../services/blockchainService', () => ({
  init: jest.fn(),
  createProperty: jest.fn().mockResolvedValue({
    txHash: '0xmockhash123',
    blockNumber: 12345,
  }),
  getNextWalletIndex: jest.fn().mockReturnValue(5),
  getSignerByIndex: jest.fn().mockResolvedValue({
    address: '0xMockAddress',
    getAddress: jest.fn().mockResolvedValue('0xMockAddress'),
  }),
}));

let registrarToken;
let citizenToken;

beforeAll(async () => {
  await mongoose.connect(TEST_MONGO_URI);
  await User.deleteMany({});
  await Property.deleteMany({});

  // Create test registrar
  const registrar = await User.create({
    email: 'registrar.test@gov.in',
    password: 'Registrar@123',
    name: 'Test Registrar',
    role: 'registrar',
    walletAddress: '0xRegistrar',
    walletIndex: 1,
  });

  // Create test citizen
  const citizen = await User.create({
    email: 'citizen.test@example.com',
    password: 'Citizen@123',
    name: 'Test Citizen',
    role: 'citizen',
    walletAddress: '0xCitizen',
    walletIndex: 2,
  });

  // Get tokens
  const regRes = await request(app)
    .post('/auth/login')
    .send({ email: registrar.email, password: 'Registrar@123' });
  registrarToken = regRes.body.token;

  const citRes = await request(app)
    .post('/auth/login')
    .send({ email: citizen.email, password: 'Citizen@123' });
  citizenToken = citRes.body.token;
});

afterAll(async () => {
  await mongoose.connection.close();
});

describe('Property Operations', () => {
  describe('POST /registrar/property', () => {
    it('should allow registrar to create property', async () => {
      const res = await request(app)
        .post('/registrar/property')
        .set('Authorization', `Bearer ${registrarToken}`)
        .field('parcelId', 'TEST-00001')
        .field('ownerEmail', 'citizen.test@example.com')
        .field('area', '100 sq.m')
        .field('location', 'Test Location')
        .field('district', 'Test District')
        .field('state', 'Test State');

      expect(res.statusCode).toBe(201);
      expect(res.body.property).toBeDefined();
      expect(res.body.txHash).toBe('0xmockhash123');
    });

    it('should reject citizen from creating property', async () => {
      const res = await request(app)
        .post('/registrar/property')
        .set('Authorization', `Bearer ${citizenToken}`)
        .field('parcelId', 'TEST-00002')
        .field('ownerEmail', 'someone@example.com');

      expect(res.statusCode).toBe(403);
    });

    it('should reject unauthenticated request', async () => {
      const res = await request(app)
        .post('/registrar/property')
        .field('parcelId', 'TEST-00003')
        .field('ownerEmail', 'someone@example.com');

      expect(res.statusCode).toBe(401);
    });
  });

  describe('GET /registrar/properties', () => {
    it('should return all properties for registrar', async () => {
      const res = await request(app)
        .get('/registrar/properties')
        .set('Authorization', `Bearer ${registrarToken}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.properties).toBeDefined();
      expect(Array.isArray(res.body.properties)).toBe(true);
    });
  });

  describe('GET /public/search', () => {
    it('should allow public search and mask owner email', async () => {
      const res = await request(app)
        .get('/public/search?parcelId=TEST-00001');

      expect(res.statusCode).toBe(200);
      expect(res.body.parcelId).toBe('TEST-00001');
      expect(res.body.ownerMasked).toContain('***'); // Email should be masked
    });

    it('should return 404 for non-existent property', async () => {
      const res = await request(app)
        .get('/public/search?parcelId=NONEXISTENT');

      expect(res.statusCode).toBe(404);
    });
  });
});

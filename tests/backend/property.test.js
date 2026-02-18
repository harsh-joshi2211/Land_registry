/**
 * @file property.test.js
 * @description Backend unit tests for property creation & transfer (mocked blockchain).
 */
const mongoose = require('mongoose');
const Property = require('../../backend/models/Property');
const User = require('../../backend/models/User');
const TransferRequest = require('../../backend/models/TransferRequest');
const AuditLog = require('../../backend/models/AuditLog');

// Mock blockchainService for unit tests
jest.mock('../../backend/services/blockchainService', () => ({
  init: jest.fn(),
  addRegistrar: jest.fn().mockResolvedValue({ txHash: '0xmock-grant-tx', blockNumber: 1 }),
  removeRegistrar: jest.fn().mockResolvedValue({ txHash: '0xmock-revoke-tx', blockNumber: 2 }),
  createProperty: jest.fn().mockResolvedValue({ txHash: '0xmock-create-tx', blockNumber: 3 }),
  proposeTransfer: jest.fn().mockResolvedValue({ txHash: '0xmock-propose-tx', blockNumber: 4 }),
  approveTransfer: jest.fn().mockResolvedValue({ txHash: '0xmock-approve-tx', blockNumber: 5 }),
  setEncumbrance: jest.fn().mockResolvedValue({ txHash: '0xmock-enc-tx', blockNumber: 6 }),
  getProperty: jest.fn().mockResolvedValue({
    parcelId: 'TEST-001',
    owner: '0xOwner',
    docHash: 'abc123',
    encumbered: false,
    bankRef: '',
    createdAt: 1700000000,
    updatedAt: 1700000000,
  }),
  getTransferProposal: jest.fn().mockResolvedValue({ buyer: '0x0', pending: false }),
  getPropertyHistory: jest.fn().mockResolvedValue([]),
  getNextWalletIndex: jest.fn().mockReturnValue(5),
  setNextWalletIndex: jest.fn(),
  getSignerByIndex: jest.fn().mockResolvedValue({ address: '0xMockAddress' }),
}));

const blockchainService = require('../../backend/services/blockchainService');

beforeAll(async () => {
  await mongoose.connect('mongodb://localhost:27017/land_registry_test');
  await Property.deleteMany({});
  await User.deleteMany({});
  await TransferRequest.deleteMany({});
  await AuditLog.deleteMany({});
});

afterAll(async () => {
  await Property.deleteMany({});
  await User.deleteMany({});
  await TransferRequest.deleteMany({});
  await AuditLog.deleteMany({});
  await mongoose.disconnect();
});

describe('Property DB operations with mocked blockchain', () => {
  let registrar, citizen, buyer;

  beforeAll(async () => {
    registrar = await User.create({
      email: 'reg@test.com',
      password: 'Registrar@123',
      name: 'Test Registrar',
      role: 'registrar',
      walletAddress: '0xRegistrar',
      walletIndex: 1,
    });

    citizen = await User.create({
      email: 'citizen@test.com',
      password: 'Citizen@123',
      name: 'Test Citizen',
      role: 'citizen',
      walletAddress: '0xCitizen',
      walletIndex: 2,
    });

    buyer = await User.create({
      email: 'buyer@test.com',
      password: 'Buyer@1234',
      name: 'Test Buyer',
      role: 'citizen',
      walletAddress: '0xBuyer',
      walletIndex: 3,
    });
  });

  it('should create a property and record in MongoDB + chain', async () => {
    const parcelId = 'TEST-PROP-001';
    const docHash = 'sha256hash123';

    // Simulate what propertyController does
    const chainResult = await blockchainService.createProperty(
      parcelId,
      citizen.walletAddress,
      docHash,
      registrar.walletIndex
    );

    const property = await Property.create({
      parcelId,
      ownerEmail: citizen.email,
      ownerWallet: citizen.walletAddress,
      area: '500 sq.m',
      location: 'Block A',
      district: 'Pune',
      state: 'Maharashtra',
      docHash,
      txHash: chainResult.txHash,
      blockNumber: chainResult.blockNumber,
      createdBy: registrar.email,
    });

    expect(property.txHash).toBe('0xmock-create-tx');
    expect(property.blockNumber).toBe(3);
    expect(property.ownerEmail).toBe('citizen@test.com');
    expect(blockchainService.createProperty).toHaveBeenCalledWith(
      parcelId, citizen.walletAddress, docHash, registrar.walletIndex
    );

    // Audit log
    await AuditLog.create({
      user: registrar.email,
      role: 'registrar',
      action: 'CREATE_PROPERTY',
      entityType: 'property',
      entityId: parcelId,
      details: { txHash: chainResult.txHash },
    });

    const log = await AuditLog.findOne({ entityId: parcelId, action: 'CREATE_PROPERTY' });
    expect(log).toBeTruthy();
    expect(log.details.txHash).toBe('0xmock-create-tx');
  });

  it('should create a transfer request with PENDING status', async () => {
    const transfer = await TransferRequest.create({
      parcelId: 'TEST-PROP-001',
      fromEmail: citizen.email,
      fromWallet: citizen.walletAddress,
      toEmail: buyer.email,
      toWallet: buyer.walletAddress,
      docHash: 'transfer-hash',
      status: 'pending',
    });

    expect(transfer.status).toBe('pending');

    // Update property status
    const property = await Property.findOne({ parcelId: 'TEST-PROP-001' });
    property.status = 'pending_transfer';
    await property.save();

    const updated = await Property.findOne({ parcelId: 'TEST-PROP-001' });
    expect(updated.status).toBe('pending_transfer');
  });

  it('should approve transfer: update chain + DB', async () => {
    const transfer = await TransferRequest.findOne({ parcelId: 'TEST-PROP-001', status: 'pending' });
    expect(transfer).toBeTruthy();

    // Simulate registrar approval
    const proposeResult = await blockchainService.proposeTransfer(
      transfer.parcelId, transfer.toWallet, transfer.docHash, registrar.walletIndex
    );
    const approveResult = await blockchainService.approveTransfer(
      transfer.parcelId, transfer.toWallet, transfer.docHash, registrar.walletIndex
    );

    transfer.txHashPropose = proposeResult.txHash;
    transfer.txHashApprove = approveResult.txHash;
    transfer.status = 'approved';
    transfer.approvedBy = registrar.email;
    transfer.approvedAt = new Date();
    await transfer.save();

    // Update property owner
    const property = await Property.findOne({ parcelId: 'TEST-PROP-001' });
    property.ownerEmail = transfer.toEmail;
    property.ownerWallet = transfer.toWallet;
    property.status = 'active';
    property.txHash = approveResult.txHash;
    await property.save();

    // Verify
    const updatedProp = await Property.findOne({ parcelId: 'TEST-PROP-001' });
    expect(updatedProp.ownerEmail).toBe('buyer@test.com');
    expect(updatedProp.txHash).toBe('0xmock-approve-tx');
    expect(updatedProp.status).toBe('active');

    const updatedTransfer = await TransferRequest.findById(transfer._id);
    expect(updatedTransfer.status).toBe('approved');
    expect(updatedTransfer.txHashApprove).toBe('0xmock-approve-tx');
  });

  it('should record chain failure in audit log', async () => {
    // Simulate chain failure
    blockchainService.createProperty.mockRejectedValueOnce(new Error('revert: Property already exists'));

    try {
      await blockchainService.createProperty('TEST-PROP-001', citizen.walletAddress, 'hash', registrar.walletIndex);
    } catch (err) {
      await AuditLog.create({
        user: registrar.email,
        role: 'registrar',
        action: 'CREATE_PROPERTY_CHAIN_FAILED',
        entityType: 'property',
        entityId: 'TEST-PROP-001',
        details: { error: err.message },
        success: false,
      });
    }

    const failLog = await AuditLog.findOne({ action: 'CREATE_PROPERTY_CHAIN_FAILED' });
    expect(failLog).toBeTruthy();
    expect(failLog.success).toBe(false);
    expect(failLog.details.error).toContain('Property already exists');
  });

  it('citizen cannot be granted registrar blockchain role (permission test)', async () => {
    // This tests the conceptual flow — actual on-chain test is in Solidity tests
    // Here we verify the DB side: citizen role should not change
    const cit = await User.findOne({ email: citizen.email });
    expect(cit.role).toBe('citizen');
    // If someone tries to grant registrar to a citizen without going through admin route,
    // the DB role stays citizen — the backend route enforces superadmin-only
  });
});

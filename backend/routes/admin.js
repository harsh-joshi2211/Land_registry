/**
 * @file admin.js
 * @description Super Admin routes — create/revoke registrars, view logs.
 */
const router = require('express').Router();
const { authenticate, authorize } = require('../middleware/auth');
const User = require('../models/User');
const AuditLog = require('../models/AuditLog');
const blockchainService = require('../services/blockchainService');
const { validateCreateRegistrar } = require('../utils/validator');
const { validationResult } = require('express-validator');

// All admin routes require superadmin
router.use(authenticate, authorize('superadmin'));

/**
 * POST /admin/create-registrar
 */
router.post('/create-registrar', validateCreateRegistrar, async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { email, name, password } = req.body;

    if (await User.findOne({ email })) {
      return res.status(409).json({ error: 'Email already registered' });
    }

    // Assign a Hardhat wallet
    const walletIndex = blockchainService.getNextWalletIndex();
    const signer = await blockchainService.getSignerByIndex(walletIndex);
    const walletAddress = signer.address || (await signer.getAddress());

    // Create user
    const user = await User.create({
      email,
      name,
      password: password || 'Registrar@' + Date.now(),
      role: 'registrar',
      walletAddress,
      walletIndex,
    });

    // Grant on-chain role
    let txHash = '';
    try {
      const result = await blockchainService.addRegistrar(walletAddress);
      txHash = result.txHash;
    } catch (chainErr) {
      // Rollback DB creation if chain fails
      await User.findByIdAndDelete(user._id);
      await AuditLog.create({
        user: req.user.email,
        role: 'superadmin',
        action: 'CREATE_REGISTRAR_CHAIN_FAILED',
        entityType: 'user',
        entityId: email,
        details: { error: chainErr.message },
        ip: req.ip,
        success: false,
      });
      return res.status(500).json({ error: 'Blockchain grant failed', details: chainErr.message });
    }

    await AuditLog.create({
      user: req.user.email,
      role: 'superadmin',
      action: 'CREATE_REGISTRAR',
      entityType: 'user',
      entityId: user._id.toString(),
      details: { walletAddress, txHash },
      ip: req.ip,
    });

    res.status(201).json({ user: user.toJSON(), walletAddress, txHash });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /admin/registrars
 */
router.get('/registrars', async (req, res, next) => {
  try {
    const registrars = await User.find({ role: 'registrar' });
    res.json({ registrars });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /admin/revoke-registrar/:id
 */
router.post('/revoke-registrar/:id', async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user || user.role !== 'registrar') {
      return res.status(404).json({ error: 'Registrar not found' });
    }

    // Revoke on-chain
    if (user.walletAddress) {
      await blockchainService.removeRegistrar(user.walletAddress);
    }

    user.isActive = false;
    await user.save();

    await AuditLog.create({
      user: req.user.email,
      role: 'superadmin',
      action: 'REVOKE_REGISTRAR',
      entityType: 'user',
      entityId: user._id.toString(),
      ip: req.ip,
    });

    res.json({ message: 'Registrar revoked', user: user.toJSON() });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /admin/audit-logs
 */
router.get('/audit-logs', async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;
    const logs = await AuditLog.find()
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);
    const total = await AuditLog.countDocuments();
    res.json({ logs, total, page, pages: Math.ceil(total / limit) });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /admin/users — list all users
 */
router.get('/users', async (req, res, next) => {
  try {
    const users = await User.find().sort({ createdAt: -1 });
    res.json({ users });
  } catch (err) {
    next(err);
  }
});

module.exports = router;

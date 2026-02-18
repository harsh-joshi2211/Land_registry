/**
 * @file authController.js
 * @description Auth handlers: login, register (citizen), OTP simulation.
 */
const jwt = require('jsonwebtoken');
const { validationResult } = require('express-validator');
const User = require('../models/User');
const AuditLog = require('../models/AuditLog');
const env = require('../config/env');

/**
 * Generate JWT for a user.
 */
function signToken(user) {
  return jwt.sign(
    { id: user._id, email: user.email, role: user.role },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN }
  );
}

/**
 * POST /auth/login
 * For superadmin/registrar: returns { requireOtp: true, tempToken } first,
 *   then POST /auth/verify-otp to get full token (demo: OTP printed to console).
 * For citizen: returns JWT directly.
 */
exports.login = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    if (!user.isActive) {
      return res.status(403).json({ error: 'Account deactivated' });
    }

    // 2FA simulation for elevated roles
    if (['superadmin', 'registrar'].includes(user.role)) {
      const otp = Math.floor(100000 + Math.random() * 900000).toString();
      user.otpSecret = otp;
      await user.save();
      console.log(`\n========= OTP for ${user.email}: ${otp} =========\n`);

      // Temp token valid for 5 min, only to verify OTP
      const tempToken = jwt.sign(
        { id: user._id, otpPending: true },
        env.JWT_SECRET,
        { expiresIn: '5m' }
      );

      return res.json({ requireOtp: true, tempToken, role: user.role });
    }

    const token = signToken(user);
    await AuditLog.create({
      user: user.email,
      role: user.role,
      action: 'LOGIN',
      entityType: 'user',
      entityId: user._id.toString(),
      ip: req.ip,
    });

    res.json({ token, user: user.toJSON() });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /auth/verify-otp  { tempToken, otp }
 */
exports.verifyOtp = async (req, res, next) => {
  try {
    const { tempToken, otp } = req.body;
    if (!tempToken || !otp) return res.status(400).json({ error: 'tempToken and otp required' });

    let decoded;
    try {
      decoded = jwt.verify(tempToken, env.JWT_SECRET);
    } catch {
      return res.status(401).json({ error: 'Invalid or expired temp token' });
    }
    if (!decoded.otpPending) return res.status(400).json({ error: 'Not an OTP token' });

    const user = await User.findById(decoded.id);
    if (!user) return res.status(404).json({ error: 'User not found' });

    if (user.otpSecret !== otp) {
      return res.status(401).json({ error: 'Invalid OTP' });
    }

    user.otpSecret = '';
    await user.save();

    const token = signToken(user);
    await AuditLog.create({
      user: user.email,
      role: user.role,
      action: 'LOGIN_OTP_VERIFIED',
      entityType: 'user',
      entityId: user._id.toString(),
      ip: req.ip,
    });

    res.json({ token, user: user.toJSON() });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /auth/register  — citizen self-registration
 */
exports.register = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { email, password, name } = req.body;

    if (await User.findOne({ email })) {
      return res.status(409).json({ error: 'Email already registered' });
    }

    const user = await User.create({
      email,
      password,
      name,
      role: 'citizen',
    });

    const token = signToken(user);
    await AuditLog.create({
      user: user.email,
      role: 'citizen',
      action: 'REGISTER',
      entityType: 'user',
      entityId: user._id.toString(),
      ip: req.ip,
    });

    res.status(201).json({ token, user: user.toJSON() });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /auth/me
 */
exports.me = async (req, res) => {
  res.json({ user: req.user });
};

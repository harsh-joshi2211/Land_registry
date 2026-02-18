/**
 * @file server.js
 * @description Express application entry point.
 *
 * PRODUCTION NOTES:
 * - Add HTTPS termination (or place behind a reverse proxy like Nginx).
 * - Implement rate limiting per endpoint (already basic via express-rate-limit).
 * - Add request ID middleware for tracing.
 * - Enable ClamAV file-scan middleware before upload processing.
 * - Add Prometheus metrics endpoint for monitoring.
 */
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const path = require('path');

const env = require('./config/env');
const connectDB = require('./config/db');
const errorHandler = require('./middleware/errorHandler');
const blockchainService = require('./services/blockchainService');

// Route imports
const adminRoutes = require('./routes/admin');
const registrarRoutes = require('./routes/registrar');
const citizenRoutes = require('./routes/citizen');
const publicRoutes = require('./routes/public');

// Auth routes (inline)
const authController = require('./controllers/authController');
const { authenticate } = require('./middleware/auth');
const { validateLogin, validateRegister } = require('./utils/validator');

const app = express();

// ---------------------------------------------------------------------------
// Middleware
// ---------------------------------------------------------------------------
app.use(helmet());
app.use(cors({ origin: ['http://localhost:3000', 'http://127.0.0.1:3000'], credentials: true }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));

// Rate limiter — TODO: per-user limits for production
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  message: { error: 'Too many requests, please try again later' },
});
app.use(limiter);

// Static uploads (demo only — production should use signed URLs)
app.use('/uploads', express.static(path.resolve(env.UPLOAD_DIR)));

// ---------------------------------------------------------------------------
// Auth Routes
// ---------------------------------------------------------------------------
app.post('/auth/login', validateLogin, authController.login);
app.post('/auth/verify-otp', authController.verifyOtp);
app.post('/auth/register', validateRegister, authController.register);
app.get('/auth/me', authenticate, authController.me);

// ---------------------------------------------------------------------------
// Feature Routes
// ---------------------------------------------------------------------------
app.use('/admin', adminRoutes);
app.use('/registrar', registrarRoutes);
app.use('/citizen', citizenRoutes);
app.use('/public', publicRoutes);

// ---------------------------------------------------------------------------
// Health check
// ---------------------------------------------------------------------------
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ---------------------------------------------------------------------------
// Error handler
// ---------------------------------------------------------------------------
app.use(errorHandler);

// ---------------------------------------------------------------------------
// Start
// ---------------------------------------------------------------------------
async function start() {
  await connectDB();
  blockchainService.init();

  app.listen(env.PORT, () => {
    console.log(`\n🏛️  Land Registry Backend running on http://localhost:${env.PORT}`);
    console.log(`   Environment: ${env.NODE_ENV}`);
    console.log(`   Contract: ${env.CONTRACT_ADDRESS || 'NOT SET — run deploy first'}\n`);
  });
}

start().catch(console.error);

module.exports = app; // for testing

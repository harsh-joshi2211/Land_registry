/**
 * @file env.js
 * @description Centralized environment variable loader for the backend.
 */
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '..', '..', '.env') });

module.exports = {
  PORT: process.env.PORT || 4000,
  NODE_ENV: process.env.NODE_ENV || 'development',
  MONGO_URI: process.env.MONGO_URI || 'mongodb://localhost:27017/land_registry',
  JWT_SECRET: process.env.JWT_SECRET || 'dev-secret-change-me',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '8h',
  HARDHAT_RPC_URL: process.env.HARDHAT_RPC_URL || 'http://127.0.0.1:8545',
  PRIVATE_KEY_ADMIN: process.env.PRIVATE_KEY_ADMIN || '',
  CONTRACT_ADDRESS: process.env.CONTRACT_ADDRESS || '',
  PYTHON_SERVICE_URL: process.env.PYTHON_SERVICE_URL || 'http://127.0.0.1:8001',
  IPFS_ENABLED: process.env.IPFS_ENABLED === 'true',
  IPFS_API_URL: process.env.IPFS_API_URL || '',
  IPFS_API_KEY: process.env.IPFS_API_KEY || '',
  IPFS_API_SECRET: process.env.IPFS_API_SECRET || '',
  UPLOAD_DIR: process.env.UPLOAD_DIR || path.resolve(__dirname, '..', 'uploads'),
  MAX_FILE_SIZE_MB: parseInt(process.env.MAX_FILE_SIZE_MB || '25', 10),
  SUPER_ADMIN_EMAIL: process.env.SUPER_ADMIN_EMAIL || 'superadmin@gov.in',
  SUPER_ADMIN_PASSWORD: process.env.SUPER_ADMIN_PASSWORD || 'SuperAdmin@123',
  SUPER_ADMIN_NAME: process.env.SUPER_ADMIN_NAME || 'Super Administrator',
};

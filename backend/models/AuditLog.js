/**
 * @file AuditLog.js
 * @description Mongoose model for audit log entries.
 */
const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema(
  {
    user: { type: String, required: true }, // email
    role: { type: String, default: '' },
    action: { type: String, required: true },
    entityType: { type: String, default: '' }, // e.g. 'property', 'transfer', 'user'
    entityId: { type: String, default: '' },
    details: { type: mongoose.Schema.Types.Mixed, default: {} },
    ip: { type: String, default: '' },
    success: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('AuditLog', auditLogSchema);

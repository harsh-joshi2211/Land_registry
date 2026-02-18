/**
 * @file Property.js
 * @description Mongoose model for property records (mirrors on-chain + metadata).
 */
const mongoose = require('mongoose');

const propertySchema = new mongoose.Schema(
  {
    parcelId: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    ownerEmail: { type: String, required: true },
    ownerWallet: { type: String, required: true },
    area: { type: String, default: '' },
    location: { type: String, default: '' },
    district: { type: String, default: '' },
    state: { type: String, default: '' },
    docHash: { type: String, required: true },
    docCID: { type: String, default: '' }, // IPFS CID or local path
    docPath: { type: String, default: '' }, // local file path
    txHash: { type: String, default: '' },
    blockNumber: { type: Number, default: 0 },
    encumbered: { type: Boolean, default: false },
    bankRef: { type: String, default: '' },
    section65bCert: { type: mongoose.Schema.Types.Mixed, default: null },
    section65bSignature: { type: String, default: '' },
    ocrConfidence: { type: Number, default: 0 }, // OCR confidence score (0-1)
    ocrText: { type: String, default: '' }, // Extracted OCR text (if any)
    status: {
      type: String,
      enum: ['pending_on_chain', 'active', 'creation_failed', 'pending_transfer', 'transferred', 'disputed'],
      default: 'pending_on_chain',
    },
    createdBy: { type: String, default: '' }, // registrar email
  },
  { timestamps: true }
);

module.exports = mongoose.model('Property', propertySchema);

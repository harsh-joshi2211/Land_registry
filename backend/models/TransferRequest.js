/**
 * @file TransferRequest.js
 * @description Mongoose model for property transfer requests.
 */
const mongoose = require('mongoose');

const transferRequestSchema = new mongoose.Schema(
  {
    parcelId: { type: String, required: true },
    fromEmail: { type: String, required: true },
    fromWallet: { type: String, required: true },
    toEmail: { type: String, required: true },
    toWallet: { type: String, required: true },
    docHash: { type: String, default: '' },
    docCID: { type: String, default: '' },
    docPath: { type: String, default: '' },
    txHashPropose: { type: String, default: '' },
    txHashApprove: { type: String, default: '' },
    section65bCert: { type: mongoose.Schema.Types.Mixed, default: null },
    section65bSignature: { type: String, default: '' },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected', 'failed'],
      default: 'pending',
    },
    rejectionReason: { type: String, default: '' },
    approvedBy: { type: String, default: '' },
    approvedAt: { type: Date },
  },
  { timestamps: true }
);

module.exports = mongoose.model('TransferRequest', transferRequestSchema);

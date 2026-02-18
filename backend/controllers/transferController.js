/**
 * @file transferController.js
 * @description Handlers for transfer request, approval, rejection.
 */
const axios = require('axios');
const TransferRequest = require('../models/TransferRequest');
const Property = require('../models/Property');
const User = require('../models/User');
const AuditLog = require('../models/AuditLog');
const blockchainService = require('../services/blockchainService');
const ipfsService = require('../services/ipfsService');
const { sha256File, sha256String } = require('../utils/hashUtils');
const env = require('../config/env');

/**
 * POST /citizen/transfer-request
 * Citizen requests a property transfer.
 */
exports.requestTransfer = async (req, res, next) => {
  try {
    const { parcelId, buyerEmail } = req.body;

    const property = await Property.findOne({ parcelId: parcelId.toUpperCase() });
    if (!property) return res.status(404).json({ error: 'Property not found' });

    // Verify requester is the current owner
    if (property.ownerEmail !== req.user.email) {
      return res.status(403).json({ error: 'You are not the owner of this property' });
    }

    if (property.encumbered) {
      return res.status(400).json({ error: 'Property is encumbered — clear encumbrance first' });
    }

    // Check buyer exists
    let buyer = await User.findOne({ email: buyerEmail });
    if (!buyer) {
      const walletIndex = blockchainService.getNextWalletIndex();
      const signer = await blockchainService.getSignerByIndex(walletIndex);
      buyer = await User.create({
        email: buyerEmail,
        password: 'TempPass@' + Date.now(),
        name: buyerEmail.split('@')[0],
        role: 'citizen',
        walletAddress: signer.address || (await signer.getAddress()),
        walletIndex,
      });
    }

    if (!buyer.walletAddress) {
      const walletIndex = blockchainService.getNextWalletIndex();
      const signer = await blockchainService.getSignerByIndex(walletIndex);
      buyer.walletAddress = signer.address || (await signer.getAddress());
      buyer.walletIndex = walletIndex;
      await buyer.save();
    }

    let docHash = '';
    let docCID = '';
    let docPath = '';
    let section65bCert = null;
    let section65bSignature = '';

    if (req.file) {
      docHash = await sha256File(req.file.path);
      const { cid, localPath } = await ipfsService.uploadDocument(req.file.path, req.file.originalname);
      docCID = cid;
      docPath = localPath || req.file.path;

      try {
        const certRes = await axios.post(`${env.PYTHON_SERVICE_URL}/generate-section65b`, {
          documentHash: docHash,
          fileName: req.file.originalname,
          uploadedBy: req.user.email,
        });
        section65bCert = certRes.data.certificate;
        section65bSignature = certRes.data.signature;
      } catch (err) {
        console.warn('Section 65B service unavailable:', err.message);
      }
    } else {
      docHash = sha256String(parcelId + buyerEmail + Date.now());
    }

    const transfer = await TransferRequest.create({
      parcelId: parcelId.toUpperCase(),
      fromEmail: req.user.email,
      fromWallet: property.ownerWallet,
      toEmail: buyerEmail,
      toWallet: buyer.walletAddress,
      docHash,
      docCID,
      docPath,
      section65bCert,
      section65bSignature,
      status: 'pending',
    });

    property.status = 'pending_transfer';
    await property.save();

    await AuditLog.create({
      user: req.user.email,
      role: req.user.role,
      action: 'REQUEST_TRANSFER',
      entityType: 'transfer',
      entityId: transfer._id.toString(),
      details: { parcelId, buyerEmail, docHash },
      ip: req.ip,
    });

    res.status(201).json({ transfer });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /registrar/transfers  — List pending transfer requests
 */
exports.listTransfers = async (req, res, next) => {
  try {
    const status = req.query.status || 'pending';
    const transfers = await TransferRequest.find({ status }).sort({ createdAt: -1 });
    res.json({ transfers });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /registrar/transfer/:id/approve
 * Registrar approves a pending transfer.
 */
exports.approveTransfer = async (req, res, next) => {
  try {
    const transfer = await TransferRequest.findById(req.params.id);
    if (!transfer) return res.status(404).json({ error: 'Transfer not found' });
    if (transfer.status !== 'pending') {
      return res.status(400).json({ error: 'Transfer is not pending' });
    }

    const property = await Property.findOne({ parcelId: transfer.parcelId });
    if (!property) return res.status(404).json({ error: 'Property not found' });

    // On-chain: propose + approve (registrar does both in demo)
    let txHashPropose = '';
    let txHashApprove = '';
    try {
      const proposeResult = await blockchainService.proposeTransfer(
        transfer.parcelId,
        transfer.toWallet,
        transfer.docHash,
        req.user.walletIndex
      );
      txHashPropose = proposeResult.txHash;

      const approveResult = await blockchainService.approveTransfer(
        transfer.parcelId,
        transfer.toWallet,
        transfer.docHash,
        req.user.walletIndex
      );
      txHashApprove = approveResult.txHash;
    } catch (chainErr) {
      transfer.status = 'failed';
      await transfer.save();

      await AuditLog.create({
        user: req.user.email,
        role: req.user.role,
        action: 'APPROVE_TRANSFER_CHAIN_FAILED',
        entityType: 'transfer',
        entityId: transfer._id.toString(),
        details: { error: chainErr.message },
        ip: req.ip,
        success: false,
      });

      return res.status(500).json({ error: 'Blockchain transaction failed', details: chainErr.message });
    }

    // Update transfer
    transfer.txHashPropose = txHashPropose;
    transfer.txHashApprove = txHashApprove;
    transfer.status = 'approved';
    transfer.approvedBy = req.user.email;
    transfer.approvedAt = new Date();
    await transfer.save();

    // Update property
    property.ownerEmail = transfer.toEmail;
    property.ownerWallet = transfer.toWallet;
    property.docHash = transfer.docHash;
    property.txHash = txHashApprove;
    property.status = 'active';
    if (transfer.section65bCert) {
      property.section65bCert = transfer.section65bCert;
      property.section65bSignature = transfer.section65bSignature;
    }
    await property.save();

    await AuditLog.create({
      user: req.user.email,
      role: req.user.role,
      action: 'APPROVE_TRANSFER',
      entityType: 'transfer',
      entityId: transfer._id.toString(),
      details: { parcelId: transfer.parcelId, txHashApprove, txHashPropose },
      ip: req.ip,
    });

    res.json({ transfer, property });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /registrar/transfer/:id/reject
 */
exports.rejectTransfer = async (req, res, next) => {
  try {
    const transfer = await TransferRequest.findById(req.params.id);
    if (!transfer) return res.status(404).json({ error: 'Transfer not found' });

    transfer.status = 'rejected';
    transfer.rejectionReason = req.body.reason || 'Rejected by registrar';
    await transfer.save();

    const property = await Property.findOne({ parcelId: transfer.parcelId });
    if (property) {
      property.status = 'active';
      await property.save();
    }

    await AuditLog.create({
      user: req.user.email,
      role: req.user.role,
      action: 'REJECT_TRANSFER',
      entityType: 'transfer',
      entityId: transfer._id.toString(),
      details: { reason: transfer.rejectionReason },
      ip: req.ip,
    });

    res.json({ transfer });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /citizen/my-properties
 */
exports.myProperties = async (req, res, next) => {
  try {
    const properties = await Property.find({ ownerEmail: req.user.email }).sort({ createdAt: -1 });
    res.json({ properties });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /citizen/my-transfers
 */
exports.myTransfers = async (req, res, next) => {
  try {
    const transfers = await TransferRequest.find({
      $or: [{ fromEmail: req.user.email }, { toEmail: req.user.email }],
    }).sort({ createdAt: -1 });
    res.json({ transfers });
  } catch (err) {
    next(err);
  }
};

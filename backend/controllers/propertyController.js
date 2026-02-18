/**
 * @file propertyController.js
 * @description Handlers for property creation, querying, encumbrance.
 */
const { validationResult } = require('express-validator');
const axios = require('axios');
const Property = require('../models/Property');
const User = require('../models/User');
const AuditLog = require('../models/AuditLog');
const blockchainService = require('../services/blockchainService');
const ipfsService = require('../services/ipfsService');
const { sha256File } = require('../utils/hashUtils');
const env = require('../config/env');

/**
 * POST /registrar/property  — Create a new property record.
 * Flow: upload → hash → Section65B cert → blockchain → MongoDB
 */
exports.createProperty = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { parcelId, ownerEmail, area, location, district, state } = req.body;

    // Check owner exists or create citizen stub
    let owner = await User.findOne({ email: ownerEmail });
    if (!owner) {
      // Auto-create citizen account with temporary password
      const walletIndex = blockchainService.getNextWalletIndex();
      const signer = await blockchainService.getSignerByIndex(walletIndex);
      owner = await User.create({
        email: ownerEmail,
        password: 'TempPass@' + Date.now(),
        name: ownerEmail.split('@')[0],
        role: 'citizen',
        walletAddress: signer.address || (await signer.getAddress()),
        walletIndex,
      });
    }

    // Ensure owner has wallet
    if (!owner.walletAddress) {
      const walletIndex = blockchainService.getNextWalletIndex();
      const signer = await blockchainService.getSignerByIndex(walletIndex);
      owner.walletAddress = signer.address || (await signer.getAddress());
      owner.walletIndex = walletIndex;
      await owner.save();
    }

    // Hash document
    let docHash = '';
    let docCID = '';
    let docPath = '';
    let section65bCert = null;
    let section65bSignature = '';

    if (req.file) {
      docHash = await sha256File(req.file.path);

      // Upload to IPFS or local
      const { cid, localPath } = await ipfsService.uploadDocument(req.file.path, req.file.originalname);
      docCID = cid;
      docPath = localPath || req.file.path;

      // Call Python service for Section 65B certificate
      try {
        const certRes = await axios.post(`${env.PYTHON_SERVICE_URL}/generate-section65b`, {
          documentHash: docHash,
          fileName: req.file.originalname,
          uploadedBy: req.user.email,
        });
        section65bCert = certRes.data.certificate;
        section65bSignature = certRes.data.signature;
      } catch (err) {
        console.warn('Section 65B service unavailable, continuing without cert:', err.message);
      }
    } else {
      // No file — use a placeholder hash for demo
      docHash = require('../utils/hashUtils').sha256String(parcelId + ownerEmail + Date.now());
    }

    // Blockchain transaction
    let txHash = '';
    let blockNumber = 0;
    try {
      const result = await blockchainService.createProperty(
        parcelId.toUpperCase(),
        owner.walletAddress,
        docHash,
        req.user.walletIndex
      );
      txHash = result.txHash;
      blockNumber = result.blockNumber;
    } catch (chainErr) {
      // Store failure
      await AuditLog.create({
        user: req.user.email,
        role: req.user.role,
        action: 'CREATE_PROPERTY_CHAIN_FAILED',
        entityType: 'property',
        entityId: parcelId,
        details: { error: chainErr.message },
        ip: req.ip,
        success: false,
      });
      return res.status(500).json({ error: 'Blockchain transaction failed', details: chainErr.message });
    }

    // MongoDB record
    const property = await Property.create({
      parcelId: parcelId.toUpperCase(),
      ownerEmail,
      ownerWallet: owner.walletAddress,
      area,
      location,
      district,
      state,
      docHash,
      docCID,
      docPath,
      txHash,
      blockNumber,
      section65bCert,
      section65bSignature,
      createdBy: req.user.email,
    });

    await AuditLog.create({
      user: req.user.email,
      role: req.user.role,
      action: 'CREATE_PROPERTY',
      entityType: 'property',
      entityId: parcelId,
      details: { txHash, blockNumber, docHash },
      ip: req.ip,
    });

    res.status(201).json({ property, txHash, blockNumber });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /registrar/properties  — List all properties
 */
exports.listProperties = async (req, res, next) => {
  try {
    const properties = await Property.find().sort({ createdAt: -1 });
    res.json({ properties });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /registrar/property/:parcelId  — Get property details (DB + chain)
 */
exports.getProperty = async (req, res, next) => {
  try {
    const { parcelId } = req.params;
    const property = await Property.findOne({ parcelId: parcelId.toUpperCase() });
    if (!property) return res.status(404).json({ error: 'Property not found' });

    let chainData = null;
    try {
      chainData = await blockchainService.getProperty(parcelId.toUpperCase());
    } catch {
      // Chain might not be available
    }

    let history = [];
    try {
      history = await blockchainService.getPropertyHistory(parcelId.toUpperCase());
    } catch {
      // Chain might not be available
    }

    res.json({ property, chainData, history });
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /registrar/property/:parcelId/encumbrance — Set/clear encumbrance
 */
exports.setEncumbrance = async (req, res, next) => {
  try {
    const { parcelId } = req.params;
    const { encumbered, bankRef } = req.body;

    const property = await Property.findOne({ parcelId: parcelId.toUpperCase() });
    if (!property) return res.status(404).json({ error: 'Property not found' });

    // Blockchain
    let txHash = '';
    try {
      const result = await blockchainService.setEncumbrance(
        parcelId.toUpperCase(),
        !!encumbered,
        bankRef || '',
        req.user.walletIndex
      );
      txHash = result.txHash;
    } catch (chainErr) {
      await AuditLog.create({
        user: req.user.email,
        role: req.user.role,
        action: 'SET_ENCUMBRANCE_CHAIN_FAILED',
        entityType: 'property',
        entityId: parcelId,
        details: { error: chainErr.message },
        ip: req.ip,
        success: false,
      });
      return res.status(500).json({ error: 'Blockchain transaction failed', details: chainErr.message });
    }

    property.encumbered = !!encumbered;
    property.bankRef = bankRef || '';
    await property.save();

    await AuditLog.create({
      user: req.user.email,
      role: req.user.role,
      action: encumbered ? 'SET_ENCUMBRANCE' : 'CLEAR_ENCUMBRANCE',
      entityType: 'property',
      entityId: parcelId,
      details: { txHash, bankRef },
      ip: req.ip,
    });

    res.json({ property, txHash });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /public/search?parcelId=...
 * Public search — masks PII.
 */
exports.publicSearch = async (req, res, next) => {
  try {
    const { parcelId } = req.query;
    if (!parcelId) return res.status(400).json({ error: 'parcelId query required' });

    const property = await Property.findOne({ parcelId: parcelId.toUpperCase() });
    if (!property) return res.status(404).json({ error: 'Property not found' });

    // Mask owner email: show first 2 chars + *** + last 2 chars before @
    const maskEmail = (email) => {
      const [local, domain] = email.split('@');
      if (local.length <= 4) return `${local[0]}***@${domain}`;
      return `${local.slice(0, 2)}***${local.slice(-2)}@${domain}`;
    };

    let history = [];
    try {
      history = await blockchainService.getPropertyHistory(parcelId.toUpperCase());
    } catch {
      // Chain unavailable
    }

    res.json({
      parcelId: property.parcelId,
      ownerMasked: maskEmail(property.ownerEmail),
      area: property.area,
      location: property.location,
      district: property.district,
      state: property.state,
      status: property.status,
      encumbered: property.encumbered,
      txHash: property.txHash,
      section65bCert: property.section65bCert,
      history,
    });
  } catch (err) {
    next(err);
  }
};

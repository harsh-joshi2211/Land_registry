/**
 * @file blockchainService.js
 * @description Ethers.js wrappers for interacting with the LandRegistry smart contract.
 *
 * DEMO: Uses server-side private keys from Hardhat accounts.
 *
 * PRODUCTION NOTES:
 * - Replace with HSM-backed signers (AWS CloudHSM / Azure Key Vault).
 * - Use multi-sig for admin transactions.
 * - Connect to permissioned network (Besu / Quorum) instead of Hardhat.
 * - Implement nonce management & retry logic for concurrent transactions.
 */
const { ethers } = require('ethers');
const fs = require('fs');
const path = require('path');
const env = require('../config/env');

let provider;
let adminSigner;
let contract;
let contractABI;

/**
 * Initialize the blockchain provider, signer, and contract instance.
 * Call this once on server startup after deploy.
 */
function init() {
  provider = new ethers.JsonRpcProvider(env.HARDHAT_RPC_URL);

  if (env.PRIVATE_KEY_ADMIN) {
    adminSigner = new ethers.Wallet(env.PRIVATE_KEY_ADMIN, provider);
  }

  // Load ABI
  const abiPath = path.resolve(__dirname, '..', 'config', 'LandRegistryABI.json');
  if (fs.existsSync(abiPath)) {
    contractABI = JSON.parse(fs.readFileSync(abiPath, 'utf8'));
  } else {
    // Fallback: try artifacts
    const artifactPath = path.resolve(
      __dirname,
      '..',
      '..',
      'artifacts',
      'contracts',
      'LandRegistry.sol',
      'LandRegistry.json'
    );
    if (fs.existsSync(artifactPath)) {
      const artifact = JSON.parse(fs.readFileSync(artifactPath, 'utf8'));
      contractABI = artifact.abi;
    } else {
      console.warn('LandRegistry ABI not found — compile & deploy first.');
      return;
    }
  }

  if (env.CONTRACT_ADDRESS && contractABI) {
    contract = new ethers.Contract(env.CONTRACT_ADDRESS, contractABI, adminSigner || provider);
    console.log('Blockchain service initialized. Contract:', env.CONTRACT_ADDRESS);
  } else {
    console.warn('CONTRACT_ADDRESS not set — blockchain calls will fail until deploy.');
  }
}

/**
 * Get a signer for a specific Hardhat account index (demo wallet pool).
 * @param {number} index  Hardhat account index (0–19)
 * @returns {Promise<ethers.Wallet>}
 */
async function getSignerByIndex(index) {
  const accounts = await provider.listAccounts();
  if (index >= accounts.length) throw new Error(`Account index ${index} out of range`);
  // For Hardhat, we can use the provider's getSigner
  return provider.getSigner(index);
}

/**
 * Get the next available wallet index from Hardhat accounts (simple counter).
 */
let _nextWalletIndex = 3; // 0 = admin, 1–2 reserved for demo registrars
function getNextWalletIndex() {
  return _nextWalletIndex++;
}

function setNextWalletIndex(idx) {
  _nextWalletIndex = idx;
}

// -------------------------------------------------------------------------
// Contract Wrappers
// -------------------------------------------------------------------------

/**
 * Grant REGISTRAR_ROLE on-chain.
 * @param {string} address  Ethereum address of the registrar.
 * @returns {Promise<{txHash: string, blockNumber: number}>}
 */
async function addRegistrar(address) {
  if (!contract) throw new Error('Contract not initialized');
  const tx = await contract.grantRegistrar(address);
  const receipt = await tx.wait();
  return { txHash: receipt.hash, blockNumber: receipt.blockNumber };
}

/**
 * Revoke REGISTRAR_ROLE on-chain.
 */
async function removeRegistrar(address) {
  if (!contract) throw new Error('Contract not initialized');
  const tx = await contract.revokeRegistrar(address);
  const receipt = await tx.wait();
  return { txHash: receipt.hash, blockNumber: receipt.blockNumber };
}

/**
 * Create property on-chain.
 * @param {string} parcelId
 * @param {string} ownerAddress
 * @param {string} docHash
 * @param {number} signerIndex  Hardhat account index of the registrar
 * @returns {Promise<{txHash: string, blockNumber: number}>}
 */
async function createProperty(parcelId, ownerAddress, docHash, signerIndex) {
  if (!contract) throw new Error('Contract not initialized');
  const signer = await getSignerByIndex(signerIndex);
  const tx = await contract.connect(signer).createProperty(parcelId, ownerAddress, docHash);
  const receipt = await tx.wait();
  return { txHash: receipt.hash, blockNumber: receipt.blockNumber };
}

/**
 * Propose a transfer on-chain.
 */
async function proposeTransfer(parcelId, buyerAddress, docHash, signerIndex) {
  if (!contract) throw new Error('Contract not initialized');
  const signer = await getSignerByIndex(signerIndex);
  const tx = await contract.connect(signer).proposeTransfer(parcelId, buyerAddress, docHash);
  const receipt = await tx.wait();
  return { txHash: receipt.hash, blockNumber: receipt.blockNumber };
}

/**
 * Approve a transfer on-chain.
 */
async function approveTransfer(parcelId, newOwnerAddress, docHash, signerIndex) {
  if (!contract) throw new Error('Contract not initialized');
  const signer = await getSignerByIndex(signerIndex);
  const tx = await contract.connect(signer).approveTransfer(parcelId, newOwnerAddress, docHash);
  const receipt = await tx.wait();
  return { txHash: receipt.hash, blockNumber: receipt.blockNumber };
}

/**
 * Set encumbrance on-chain.
 */
async function setEncumbrance(parcelId, encumbered, bankRef, signerIndex) {
  if (!contract) throw new Error('Contract not initialized');
  const signer = await getSignerByIndex(signerIndex);
  const tx = await contract.connect(signer).setEncumbrance(parcelId, encumbered, bankRef);
  const receipt = await tx.wait();
  return { txHash: receipt.hash, blockNumber: receipt.blockNumber };
}

/**
 * Read property from chain.
 */
async function getProperty(parcelId) {
  if (!contract) throw new Error('Contract not initialized');
  const prop = await contract.getProperty(parcelId);
  return {
    parcelId: prop.parcelId,
    owner: prop.owner,
    docHash: prop.docHash,
    encumbered: prop.encumbered,
    bankRef: prop.bankRef,
    createdAt: Number(prop.createdAt),
    updatedAt: Number(prop.updatedAt),
  };
}

/**
 * Get transfer proposal from chain.
 */
async function getTransferProposal(parcelId) {
  if (!contract) throw new Error('Contract not initialized');
  const p = await contract.getTransferProposal(parcelId);
  return {
    buyer: p.buyer,
    docHash: p.docHash,
    pending: p.pending,
    proposedAt: Number(p.proposedAt),
  };
}

/**
 * Get all past events for a parcel (history timeline).
 */
async function getPropertyHistory(parcelId) {
  if (!contract) throw new Error('Contract not initialized');
  const events = [];

  // PropertyCreated
  const createdFilter = contract.filters.PropertyCreated(parcelId);
  const created = await contract.queryFilter(createdFilter);
  created.forEach((e) =>
    events.push({
      event: 'PropertyCreated',
      owner: e.args.owner,
      docHash: e.args.docHash,
      timestamp: Number(e.args.timestamp),
      txHash: e.transactionHash,
      blockNumber: e.blockNumber,
    })
  );

  // TransferApproved
  const approvedFilter = contract.filters.TransferApproved(parcelId);
  const approved = await contract.queryFilter(approvedFilter);
  approved.forEach((e) =>
    events.push({
      event: 'TransferApproved',
      previousOwner: e.args.previousOwner,
      newOwner: e.args.newOwner,
      docHash: e.args.docHash,
      timestamp: Number(e.args.timestamp),
      txHash: e.transactionHash,
      blockNumber: e.blockNumber,
    })
  );

  // EncumbranceUpdated
  const encFilter = contract.filters.EncumbranceUpdated(parcelId);
  const enc = await contract.queryFilter(encFilter);
  enc.forEach((e) =>
    events.push({
      event: 'EncumbranceUpdated',
      encumbered: e.args.encumbered,
      bankRef: e.args.bankRef,
      timestamp: Number(e.args.timestamp),
      txHash: e.transactionHash,
      blockNumber: e.blockNumber,
    })
  );

  events.sort((a, b) => a.timestamp - b.timestamp);
  return events;
}

module.exports = {
  init,
  addRegistrar,
  removeRegistrar,
  createProperty,
  proposeTransfer,
  approveTransfer,
  setEncumbrance,
  getProperty,
  getTransferProposal,
  getPropertyHistory,
  getNextWalletIndex,
  setNextWalletIndex,
  getSignerByIndex,
};

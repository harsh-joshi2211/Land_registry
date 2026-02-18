/**
 * @file ipfsService.js
 * @description Optional IPFS upload via Pinata. Falls back to local storage when disabled.
 *
 * PRODUCTION NOTES:
 * - Use enterprise pinning (Pinata Pro / Infura / government S3 with WORM).
 * - Encrypt documents at rest before pinning.
 * - Implement virus scanning (ClamAV) before upload.
 */
const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');
const path = require('path');
const env = require('../config/env');

/**
 * Upload a file to IPFS via Pinata or save locally.
 * @param {string} filePath  Absolute path to the file.
 * @param {string} fileName  Original filename.
 * @returns {Promise<{cid: string, localPath: string}>}
 */
async function uploadDocument(filePath, fileName) {
  if (env.IPFS_ENABLED && env.IPFS_API_KEY) {
    return uploadToPinata(filePath, fileName);
  }
  return saveLocally(filePath, fileName);
}

async function uploadToPinata(filePath, fileName) {
  const data = new FormData();
  data.append('file', fs.createReadStream(filePath), { filename: fileName });
  data.append('pinataMetadata', JSON.stringify({ name: fileName }));

  const res = await axios.post(`${env.IPFS_API_URL}/pinning/pinFileToIPFS`, data, {
    maxBodyLength: Infinity,
    headers: {
      ...data.getHeaders(),
      pinata_api_key: env.IPFS_API_KEY,
      pinata_secret_api_key: env.IPFS_API_SECRET,
    },
  });

  return { cid: res.data.IpfsHash, localPath: '' };
}

async function saveLocally(filePath, fileName) {
  const destDir = env.UPLOAD_DIR;
  if (!fs.existsSync(destDir)) {
    fs.mkdirSync(destDir, { recursive: true });
  }
  const destPath = path.join(destDir, `${Date.now()}-${fileName}`);
  fs.copyFileSync(filePath, destPath);
  return { cid: '', localPath: destPath };
}

module.exports = { uploadDocument };

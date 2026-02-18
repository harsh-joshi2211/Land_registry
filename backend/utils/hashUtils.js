/**
 * @file hashUtils.js
 * @description SHA-256 hashing utilities.
 */
const crypto = require('crypto');
const fs = require('fs');

/**
 * Compute SHA-256 hash of a Buffer.
 * @param {Buffer} buffer
 * @returns {string} hex digest
 */
function sha256Buffer(buffer) {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

/**
 * Compute SHA-256 hash of a file.
 * @param {string} filePath
 * @returns {Promise<string>} hex digest
 */
async function sha256File(filePath) {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash('sha256');
    const stream = fs.createReadStream(filePath);
    stream.on('data', (chunk) => hash.update(chunk));
    stream.on('end', () => resolve(hash.digest('hex')));
    stream.on('error', reject);
  });
}

/**
 * Compute SHA-256 hash of a string.
 * @param {string} str
 * @returns {string}
 */
function sha256String(str) {
  return crypto.createHash('sha256').update(str).digest('hex');
}

module.exports = { sha256Buffer, sha256File, sha256String };

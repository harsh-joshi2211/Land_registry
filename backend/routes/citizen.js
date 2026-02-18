/**
 * @file citizen.js
 * @description Citizen routes — view properties, request transfers, upload docs.
 */
const router = require('express').Router();
const multer = require('multer');
const path = require('path');
const { authenticate, authorize } = require('../middleware/auth');
const transferController = require('../controllers/transferController');
const { validateTransferRequest } = require('../utils/validator');
const env = require('../config/env');

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = env.UPLOAD_DIR;
    const fs = require('fs');
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${file.originalname}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: env.MAX_FILE_SIZE_MB * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ['.pdf', '.jpg', '.jpeg', '.png', '.tiff'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext)) cb(null, true);
    else cb(new Error('Only PDF and image files are allowed'));
  },
});

router.use(authenticate, authorize('citizen'));

// My properties
router.get('/my-properties', transferController.myProperties);

// My transfers
router.get('/my-transfers', transferController.myTransfers);

// Request transfer
router.post('/transfer-request', upload.single('document'), validateTransferRequest, transferController.requestTransfer);

module.exports = router;

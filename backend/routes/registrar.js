/**
 * @file registrar.js
 * @description Registrar routes — property CRUD, transfer management, encumbrances.
 */
const router = require('express').Router();
const multer = require('multer');
const path = require('path');
const { authenticate, authorize } = require('../middleware/auth');
const propertyController = require('../controllers/propertyController');
const transferController = require('../controllers/transferController');
const { validateCreateProperty } = require('../utils/validator');
const env = require('../config/env');

// File upload config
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

// All registrar routes require registrar role
router.use(authenticate, authorize('registrar'));

// Property
router.post('/property', upload.single('document'), validateCreateProperty, propertyController.createProperty);
router.get('/properties', propertyController.listProperties);
router.get('/property/:parcelId', propertyController.getProperty);
router.put('/property/:parcelId/encumbrance', propertyController.setEncumbrance);

// Transfers
router.get('/transfers', transferController.listTransfers);
router.post('/transfer/:id/approve', transferController.approveTransfer);
router.post('/transfer/:id/reject', transferController.rejectTransfer);

module.exports = router;

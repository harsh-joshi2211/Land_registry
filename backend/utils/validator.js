/**
 * @file validator.js
 * @description Express-validator validation chains for common inputs.
 */
const { body, param, query } = require('express-validator');

const validateLogin = [
  body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
];

const validateRegister = [
  body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
  body('name').trim().notEmpty().withMessage('Name is required'),
];

const validateCreateRegistrar = [
  body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('password')
    .optional()
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters'),
];

const validateParcelId = [
  param('parcelId').trim().notEmpty().withMessage('Parcel ID is required'),
];

const validateCreateProperty = [
  body('parcelId').trim().notEmpty().withMessage('Parcel ID is required'),
  body('ownerEmail').isEmail().normalizeEmail().withMessage('Owner email required'),
  body('area').optional().trim(),
  body('location').optional().trim(),
];

const validateTransferRequest = [
  body('parcelId').trim().notEmpty().withMessage('Parcel ID is required'),
  body('buyerEmail').isEmail().normalizeEmail().withMessage('Buyer email required'),
];

const validatePublicSearch = [
  query('parcelId').optional().trim(),
  query('district').optional().trim(),
];

module.exports = {
  validateLogin,
  validateRegister,
  validateCreateRegistrar,
  validateParcelId,
  validateCreateProperty,
  validateTransferRequest,
  validatePublicSearch,
};

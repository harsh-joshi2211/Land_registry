/**
 * @file public.js
 * @description Public routes — property search, history, Section 65B cert view, PDF generation.
 */
const router = require('express').Router();
const propertyController = require('../controllers/propertyController');
const Property = require('../models/Property');
const pdfService = require('../services/pdfService');

/**
 * GET /public/search?parcelId=XYZ
 */
router.get('/search', propertyController.publicSearch);

/**
 * GET /public/title-deed/:parcelId — Download official Title Deed PDF with Section 65B certificate
 */
router.get('/title-deed/:parcelId', async (req, res, next) => {
  try {
    const property = await Property.findOne({
      parcelId: req.params.parcelId.toUpperCase(),
    });
    if (!property) {
      return res.status(404).json({ error: 'Property not found' });
    }

    // Generate PDF
    const pdfBuffer = await pdfService.generateTitleDeed(property);

    // Set headers for PDF download
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="TitleDeed_${property.parcelId}.pdf"`,
      'Content-Length': pdfBuffer.length,
    });

    res.send(pdfBuffer);
  } catch (err) {
    console.error('PDF generation error:', err);
    next(err);
  }
});

/**
 * GET /public/section65b/:parcelId — View Section 65B certificate (limited auth)
 */
router.get('/section65b/:parcelId', async (req, res, next) => {
  try {
    const property = await Property.findOne({
      parcelId: req.params.parcelId.toUpperCase(),
    });
    if (!property) return res.status(404).json({ error: 'Property not found' });
    if (!property.section65bCert) {
      return res.status(404).json({ error: 'No Section 65B certificate on file' });
    }

    res.json({
      parcelId: property.parcelId,
      certificate: property.section65bCert,
      signature: property.section65bSignature,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;

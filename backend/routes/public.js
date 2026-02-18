/**
 * @file public.js
 * @description Public routes — property search, history, Section 65B cert view.
 */
const router = require('express').Router();
const propertyController = require('../controllers/propertyController');
const Property = require('../models/Property');

/**
 * GET /public/search?parcelId=XYZ
 */
router.get('/search', propertyController.publicSearch);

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

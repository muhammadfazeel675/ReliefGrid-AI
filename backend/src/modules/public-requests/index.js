// Public relief request form (RR-01, S2-10). No login; rate limited per network address.
const express = require('express');
const rateLimit = require('express-rate-limit');
const config = require('../../config/env');
const service = require('../../services/reliefRequest.service');
const asyncHandler = require('../../utils/asyncHandler');
const { coordinateRules } = require('../../models/plugins/geoPoint');
const { validate } = require('../../middleware/validate');
const { NEED_TYPES } = require('../../config/operations');

const router = express.Router();

// Many households can share one connection in a relief camp, so the limit is generous.
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: config.isTest ? 1000 : 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: { code: 'RATE_LIMITED', message: 'Too many requests were sent from this connection. Please wait 15 minutes and try again.' } },
});

router.post(
  '/',
  limiter,
  validate({
    body: {
      submitterName: { type: 'string', max: 100, label: 'Name' },
      locationText: { type: 'string', required: true, min: 2, max: 200, label: 'Location' },
      ...coordinateRules(false),
      householdSize: { type: 'integer', required: true, min: 1, max: 500, label: 'Household size' },
      needType: { type: 'enum', values: NEED_TYPES, required: true, label: 'Main need' },
      needDescription: { type: 'text', required: true, min: 3, max: 2000, label: 'Need description' },
    },
  }),
  asyncHandler(async (req, res) => {
    const request = await service.submitPublic(req.body, { req });
    res.status(201).json({ referenceNo: request.referenceNo, submittedAt: request.submittedAt });
  })
);

module.exports = { basePath: '/public/requests', router };

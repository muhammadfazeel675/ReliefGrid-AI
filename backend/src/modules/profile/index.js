// Profile view and update for the logged-in user (AC-08, S1-36, S1-38).
// Email and role are not user-editable; every change is logged.
const express = require('express');
const User = require('../../models/User');
const asyncHandler = require('../../utils/asyncHandler');
const audit = require('../../services/audit.service');
const { validate } = require('../../middleware/validate');
const { authenticate } = require('../../middleware/auth');

const router = express.Router();
router.use(authenticate);

const EDITABLE = ['name', 'organization', 'phone'];

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.user.id);
    res.json({ user: user.toSafeJSON() });
  })
);

router.patch(
  '/',
  validate({
    body: {
      name: { type: 'string', min: 2, max: 100, label: 'Name' },
      organization: { type: 'string', min: 2, max: 150, label: 'Organization' },
      phone: { type: 'string', max: 30, pattern: /^[+0-9 ()-]*$/, patternMessage: 'Phone may only contain digits, spaces and + ( ) -', label: 'Phone' },
    },
  }),
  asyncHandler(async (req, res) => {
    // validate() keeps only the editable fields, so email and role in the body are ignored.
    const user = await User.findById(req.user.id);
    const changes = {};
    for (const field of EDITABLE) {
      if (req.body[field] !== undefined && req.body[field] !== (user[field] || '')) {
        changes[field] = { from: user[field] || '', to: req.body[field] };
        user[field] = req.body[field];
      }
    }
    if (Object.keys(changes).length) {
      await user.save();
      await audit.record({ action: 'profile.updated', module: 'profile', recordId: user._id, actor: req.user, details: changes, req });
    }
    res.json({ user: user.toSafeJSON(), changed: Object.keys(changes) });
  })
);

module.exports = { basePath: '/profile', router };

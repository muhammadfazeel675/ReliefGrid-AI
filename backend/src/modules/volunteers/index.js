// Volunteer registration, availability, directory and the skills list (VS-01, VS-03, VS-07).
const express = require('express');
const rateLimit = require('express-rate-limit');
const config = require('../../config/env');
const Skill = require('../../models/Skill');
const service = require('../../services/volunteer.service');
const audit = require('../../services/audit.service');
const AppError = require('../../utils/AppError');
const asyncHandler = require('../../utils/asyncHandler');
const { coordinateRules } = require('../../models/plugins/geoPoint');
const { validate } = require('../../middleware/validate');
const { authenticate, authorize } = require('../../middleware/auth');
const { ROLES, ADMIN_ROLES } = require('../../config/roles');

const router = express.Router();
const volunteerOnly = [authenticate, authorize(ROLES.VOLUNTEER)];
const systemAdminOnly = [authenticate, authorize(ROLES.SYSTEM_ADMIN)];

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: config.isTest ? 1000 : 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: { code: 'RATE_LIMITED', message: 'Too many registrations from this connection. Please try again later.' } },
});

router.post(
  '/',
  limiter,
  validate({
    body: {
      name: { type: 'string', required: true, min: 2, max: 100, label: 'Full name' },
      email: { type: 'email', required: true, label: 'Email' },
      phone: { type: 'string', required: true, min: 7, max: 30, pattern: /^[+0-9 ()-]*$/, patternMessage: 'Phone may only contain digits, spaces and + ( ) -', label: 'Phone' },
      organization: { type: 'string', required: true, min: 2, max: 150, label: 'Organization' },
      locationText: { type: 'string', required: true, min: 2, max: 200, label: 'Location' },
      ...coordinateRules(false),
      skills: { type: 'array', max: 30, items: { type: 'string', max: 50 }, default: [], label: 'Skills' },
    },
  }),
  asyncHandler(async (req, res) => {
    if (!req.body.skills.length) throw AppError.badRequest('Select at least one skill', { skills: 'Select at least one skill' });
    const { emailSent } = await service.register(req.body, { req });
    res.status(201).json({
      emailSent,
      message: emailSent
        ? 'Thank you for registering. Open the link we have emailed you to verify your address and choose a password.'
        : 'You are registered, but the verification email could not be sent. Use "Resend the verification email" on the login page.',
    });
  })
);

router.get(
  '/',
  authenticate,
  authorize(ADMIN_ROLES, ROLES.FIELD_COORDINATOR),
  validate({
    query: {
      q: { type: 'string', max: 100 },
      skills: { type: 'array', max: 30, items: { type: 'string', max: 50 } },
      available: { type: 'boolean' },
      location: { type: 'string', max: 100 },
      organization: { type: 'string', max: 150 },
    },
  }),
  asyncHandler(async (req, res) => {
    res.json({ volunteers: await service.search(req.validatedQuery) });
  })
);

function sendProfile(req, res, profile) {
  res.json({
    volunteer: {
      ...service.serialize(profile, req.user),
      availabilityHistory: profile.availabilityHistory.slice(-5).reverse().map((h) => ({ available: h.available, at: h.at })),
    },
  });
}

router.get(
  '/me',
  volunteerOnly,
  asyncHandler(async (req, res) => sendProfile(req, res, await service.mine(req.user)))
);

router.patch(
  '/me/availability',
  volunteerOnly,
  validate({ body: { available: { type: 'boolean', required: true, label: 'Availability' } } }),
  asyncHandler(async (req, res) => sendProfile(req, res, await service.setAvailability(req.user, req.body.available, { req })))
);

const skillJson = (s) => ({ id: s._id.toString(), name: s.name, active: s.active });

// Active skills for the public form.
router.get(
  '/skills',
  asyncHandler(async (_req, res) => {
    res.json({ skills: (await Skill.list({ activeOnly: true })).map(skillJson) });
  })
);

router.get(
  '/skills/all',
  systemAdminOnly,
  asyncHandler(async (_req, res) => {
    res.json({ skills: (await Skill.list()).map(skillJson) });
  })
);

router.post(
  '/skills',
  systemAdminOnly,
  validate({ body: { name: { type: 'string', required: true, min: 2, max: 50, pattern: /^[^,]+$/, patternMessage: 'Skill cannot contain a comma', label: 'Skill' } } }),
  asyncHandler(async (req, res) => {
    const { name } = req.body;
    await Skill.list();
    if (await Skill.exists({ key: name.toLowerCase() })) throw AppError.conflict('This skill is already on the list', 'DUPLICATE');
    const skill = await Skill.create({ name, key: name.toLowerCase() });
    await audit.record({ action: 'skill.added', module: 'volunteers', recordId: skill._id, actor: req.user, details: { name }, req });
    res.status(201).json({ skill: skillJson(skill) });
  })
);

router.patch(
  '/skills/:id',
  systemAdminOnly,
  validate({ params: { id: { type: 'objectId', required: true } }, body: { active: { type: 'boolean', required: true, label: 'Active' } } }),
  asyncHandler(async (req, res) => {
    const skill = await Skill.findByIdAndUpdate(req.params.id, { active: req.body.active }, { new: true });
    if (!skill) throw AppError.notFound('Skill not found');
    await audit.record({ action: skill.active ? 'skill.activated' : 'skill.deactivated', module: 'volunteers', recordId: skill._id, actor: req.user, details: { name: skill.name }, req });
    res.json({ skill: skillJson(skill) });
  })
);

module.exports = { basePath: '/volunteers', router };

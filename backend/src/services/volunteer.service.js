// Volunteer registration, availability and search (VS-01, VS-03, VS-07).
const Skill = require('../models/Skill');
const User = require('../models/User');
const Volunteer = require('../models/Volunteer');
const AppError = require('../utils/AppError');
const audit = require('./audit.service');
const realtime = require('./realtime');
const { emitAsync } = require('../utils/events');
const { toPoint } = require('../models/plugins/geoPoint');
const { contains } = require('../utils/search');
const { ROLES, ACCOUNT_STATUS } = require('../config/roles');

const HISTORY_LIMIT = 100;

function serialize(v, user) {
  return {
    id: v._id.toString(),
    name: user.name,
    email: user.email,
    phone: user.phone || '',
    organization: user.organization,
    skills: v.skills,
    locationText: v.locationText,
    available: v.available,
    activeAssignments: v.activeAssignments,
    hoursLogged: v.hoursLogged,
  };
}

/** Creates the volunteer's account and profile. The account waits for email verification. */
async function register({ name, email, phone, organization, skills, locationText, lat, lng }, { req }) {
  if (await User.exists({ email })) throw AppError.conflict('Email already registered', 'DUPLICATE_EMAIL');
  const offered = new Set((await Skill.list({ activeOnly: true })).map((s) => s.name));
  const chosen = [...new Set(skills)];
  if (chosen.some((s) => !offered.has(s))) throw AppError.badRequest('Choose skills from the list', { skills: 'Choose skills from the list' });

  let user;
  try {
    user = await User.create({ name, email, phone, organization, role: ROLES.VOLUNTEER, status: ACCOUNT_STATUS.PENDING });
  } catch (err) {
    if (err.code === 11000) throw AppError.conflict('Email already registered', 'DUPLICATE_EMAIL');
    throw err;
  }
  try {
    await Volunteer.create({ user: user._id, skills: chosen, locationText, location: toPoint({ lat, lng }) });
  } catch (err) {
    // Without its profile the account would block the email address, so it is taken back.
    await User.deleteOne({ _id: user._id });
    throw err;
  }
  await audit.record({ action: 'volunteer.registered', module: 'volunteers', recordId: user._id, actor: user, details: { organization, skills: chosen }, req });
  try {
    await emitAsync('user.created', { user, req });
    return { emailSent: true };
  } catch (err) {
    console.error('[volunteers] verification email failed', err.message);
    return { emailSent: false };
  }
}

/** The logged-in volunteer's profile; accounts made by an administrator get an empty one. */
async function mine(user) {
  return Volunteer.findOneAndUpdate({ user: user._id }, { $setOnInsert: { skills: [] } }, { new: true, upsert: true, setDefaultsOnInsert: true });
}

async function setAvailability(user, available, { req }) {
  const profile = await mine(user);
  if (profile.available === available) return profile;
  const updated = await Volunteer.findByIdAndUpdate(
    profile._id,
    { available, $push: { availabilityHistory: { $each: [{ available, at: new Date() }], $slice: -HISTORY_LIMIT } } },
    { new: true }
  );
  await audit.record({ action: 'volunteer.availability_changed', module: 'volunteers', recordId: user._id, actor: user, details: { available }, req });
  await realtime.publish('volunteers', 'updated');
  return updated;
}

/** Directory of activated volunteers. With several skills, a volunteer must have all of them. */
async function search({ q, skills, available, location, organization }) {
  const match = {};
  if (skills?.length) match.skills = { $all: skills };
  if (available !== undefined) match.available = available;
  if (location) match.locationText = contains(location);
  const account = { 'account.status': ACCOUNT_STATUS.ACTIVE, 'account.role': ROLES.VOLUNTEER };
  if (organization) account['account.organization'] = contains(organization);
  if (q) account.$or = [{ 'account.name': contains(q) }, { 'account.organization': contains(q) }];
  const rows = await Volunteer.aggregate([
    { $match: match },
    { $lookup: { from: User.collection.name, localField: 'user', foreignField: '_id', as: 'account' } },
    { $unwind: '$account' },
    { $match: account },
    { $sort: { 'account.name': 1 } },
    { $limit: 500 },
  ]);
  return rows.map((v) => serialize(v, v.account));
}

module.exports = { register, mine, setAvailability, search, serialize };

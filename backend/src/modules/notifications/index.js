// Notifications of the logged-in user (IM-09, RR-06).
const express = require('express');
const Notification = require('../../models/Notification');
const asyncHandler = require('../../utils/asyncHandler');
const { authenticate } = require('../../middleware/auth');

const router = express.Router();

router.get(
  '/',
  authenticate,
  asyncHandler(async (req, res) => {
    const [items, unread] = await Promise.all([
      Notification.find({ user: req.user.id }).sort({ createdAt: -1 }).limit(20).lean(),
      Notification.countDocuments({ user: req.user.id, readAt: null }),
    ]);
    res.json({
      unread,
      notifications: items.map((n) => ({
        id: n._id.toString(),
        title: n.title,
        message: n.message,
        link: n.link,
        read: Boolean(n.readAt),
        createdAt: n.createdAt,
      })),
    });
  })
);

router.post(
  '/read',
  authenticate,
  asyncHandler(async (req, res) => {
    await Notification.updateMany({ user: req.user.id, readAt: null }, { readAt: new Date() });
    res.json({ ok: true });
  })
);

module.exports = { basePath: '/notifications', router };

// Notifies a user in the portal, in the browser (real-time gateway) and by email.
const Notification = require('../models/Notification');
const mailer = require('./mailer');
const realtime = require('./realtime');
const { appLink } = require('./emailTemplates');

/** Never throws: the action that triggered the notification has already been saved. */
async function notify(user, { title, message, link = '', linkLabel }) {
  try {
    await Notification.create({ user: user._id, title, message, link });
    await realtime.publish('notifications', 'created', { data: { title, message, link }, userId: user._id });
  } catch (err) {
    console.error('[notify] could not save notification', err.message);
  }
  try {
    await mailer.sendTemplate('notification', user.email, {
      name: user.name,
      heading: title,
      message,
      link: link ? appLink(link) : undefined,
      linkLabel,
    });
    return { emailed: true };
  } catch (err) {
    console.error('[notify] could not send email', err.message);
    return { emailed: false };
  }
}

module.exports = { notify };

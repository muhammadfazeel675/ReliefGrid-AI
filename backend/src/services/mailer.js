// Email sending through nodemailer and SMTP settings from the environment.
// Foundation version used by OTP delivery. Marwa's work (S1-24) adds the shared HTML templates.
// With no SMTP_HOST set (development), emails are printed to the console instead of sent.
// In tests they are kept in `outbox` so tests can read links and codes.
const nodemailer = require('nodemailer');
const config = require('../config/env');

const outbox = [];
let transporter = null;

function getTransporter() {
  if (!config.smtp.host) return null;
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: config.smtp.host,
      port: config.smtp.port,
      secure: config.smtp.secure,
      auth: config.smtp.user ? { user: config.smtp.user, pass: config.smtp.pass } : undefined,
    });
  }
  return transporter;
}

async function sendMail({ to, subject, text, html }) {
  const message = { from: config.smtp.from, to, subject, text, html };
  if (config.isTest) {
    outbox.push(message);
    return { queued: true };
  }
  const t = getTransporter();
  if (!t) {
    console.log(`\n[mail] To: ${to}\n[mail] Subject: ${subject}\n${text}\n`);
    return { logged: true };
  }
  return t.sendMail(message);
}

module.exports = { sendMail, outbox };

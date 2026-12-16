// Email service (S1-24): nodemailer over SMTP with shared ReliefGrid templates.
// With no SMTP_HOST set (development), emails are printed to the console instead of sent.
// In tests they are kept in `outbox` so tests can read links and codes.
const nodemailer = require('nodemailer');
const config = require('../config/env');
const { renderTemplate, renderLayout } = require('./emailTemplates');

const outbox = [];
let transporter = null;

function getTransporter() {
  if (!config.smtp.host) return null;
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: config.smtp.host,
      port: config.smtp.port,
      secure: config.smtp.secure,
      // Port 587 upgrades to TLS with STARTTLS; credentials never travel in plain text (NFR-02).
      requireTLS: !config.smtp.secure,
      auth: config.smtp.user ? { user: config.smtp.user, pass: config.smtp.pass } : undefined,
    });
  }
  return transporter;
}

/** Sends an email. Plain-text emails are wrapped in the shared HTML layout. */
async function sendMail({ to, subject, text, html }) {
  const message = {
    from: config.smtp.from,
    to,
    subject,
    text,
    html: html || renderLayout({ heading: subject, paragraphs: String(text || '').split(/\n{2,}/) }),
  };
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

/** Sends one of the shared templates, e.g. sendTemplate('verifyEmail', to, { name, link }). */
async function sendTemplate(name, to, vars) {
  const { subject, text, html } = renderTemplate(name, vars);
  return sendMail({ to, subject, text, html });
}

module.exports = { sendMail, sendTemplate, outbox };

// Shared email templates (S1-24). Every template returns a subject, a plain-text body and an
// HTML body built on one layout, so all ReliefGrid emails look the same.
const config = require('../config/env');

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderLayout({ heading, paragraphs = [], button, footnote }) {
  const body = paragraphs
    .filter(Boolean)
    .map((p) => `<p style="margin:0 0 16px;line-height:1.5">${escapeHtml(p)}</p>`)
    .join('');
  const cta = button
    ? `<p style="margin:24px 0"><a href="${escapeHtml(button.href)}" style="background:#1d4ed8;color:#ffffff;padding:12px 20px;border-radius:6px;text-decoration:none;font-weight:600">${escapeHtml(button.label)}</a></p>
       <p style="margin:0 0 16px;font-size:13px;color:#475569">If the button does not work, copy this link into your browser:<br>${escapeHtml(button.href)}</p>`
    : '';
  const note = footnote
    ? `<p style="margin:16px 0 0;font-size:13px;color:#475569">${escapeHtml(footnote)}</p>`
    : '';
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>${escapeHtml(heading)}</title></head>
<body style="margin:0;background:#f1f5f9;font-family:Segoe UI,Arial,sans-serif;color:#0f172a">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px">
    <table role="presentation" width="560" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:8px;padding:32px">
      <tr><td>
        <p style="margin:0 0 24px;font-weight:700;color:#1d4ed8">ReliefGrid AI</p>
        <h1 style="margin:0 0 16px;font-size:20px">${escapeHtml(heading)}</h1>
        ${body}${cta}${note}
      </td></tr>
    </table>
    <p style="font-size:12px;color:#64748b">This is an automated message from ReliefGrid AI. Please do not reply.</p>
  </td></tr></table>
</body></html>`;
}

function plainText({ heading, paragraphs = [], button, footnote }) {
  return [heading, ...paragraphs, button ? `${button.label}: ${button.href}` : '', footnote || '']
    .filter(Boolean)
    .join('\n\n');
}

const templates = {
  verifyEmail: ({ name, link }) => ({
    subject: 'Verify your ReliefGrid AI account',
    heading: 'Confirm your email address',
    paragraphs: [
      `Hello ${name},`,
      'An account has been created for you on ReliefGrid AI. Confirm your email address and choose a password to activate it.',
    ],
    button: { label: 'Verify email and set password', href: link },
    footnote: 'This link expires in 24 hours. If you did not expect this email, you can ignore it.',
  }),
  passwordReset: ({ name, link }) => ({
    subject: 'Reset your ReliefGrid AI password',
    heading: 'Reset your password',
    paragraphs: [`Hello ${name},`, 'We received a request to reset your password. Use the button below to choose a new one.'],
    button: { label: 'Choose a new password', href: link },
    footnote: 'This link expires in 24 hours and can be used once. If you did not ask for a reset, ignore this email: your password stays the same.',
  }),
  passwordChanged: ({ name }) => ({
    subject: 'Your ReliefGrid AI password was changed',
    heading: 'Password changed',
    paragraphs: [`Hello ${name},`, 'Your password was changed. If this was not you, contact your system administrator straight away.'],
  }),
  notification: ({ name, heading, message, link, linkLabel }) => ({
    subject: heading,
    heading,
    paragraphs: [name ? `Hello ${name},` : '', message],
    button: link ? { label: linkLabel || 'Open ReliefGrid AI', href: link } : undefined,
  }),
};

function renderTemplate(name, vars = {}) {
  const build = templates[name];
  if (!build) throw new Error(`Unknown email template "${name}"`);
  const content = build(vars);
  return { subject: content.subject, text: plainText(content), html: renderLayout(content) };
}

function appLink(path) {
  return `${config.appUrl.replace(/\/$/, '')}${path}`;
}

module.exports = { renderTemplate, renderLayout, escapeHtml, appLink, templates };

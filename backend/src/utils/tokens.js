const crypto = require('crypto');

// Random URL-safe token for email links. Only its SHA-256 hash is stored, so a database leak
// does not expose working links.
function randomToken(bytes = 32) {
  return crypto.randomBytes(bytes).toString('hex');
}

function hashToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

function sixDigitCode() {
  return String(crypto.randomInt(0, 1000000)).padStart(6, '0');
}

module.exports = { randomToken, hashToken, sixDigitCode };

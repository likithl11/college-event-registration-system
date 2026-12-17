const crypto = require('crypto');

/**
 * Generates a readable, unique registration identifier, e.g. REG-2026-A9C4E1B2.
 */
function generateRegistrationId() {
  const year = new Date().getFullYear();
  const suffix = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `REG-${year}-${suffix}`;
}

module.exports = { generateRegistrationId };

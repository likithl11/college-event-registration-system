const jwt = require('jsonwebtoken');

/**
 * Generates a signed JWT containing the user ID and role.
 */
function generateToken(user) {
  const secret = process.env.JWT_SECRET || 'dev_fallback_jwt_secret_change_in_prod';
  const expiresIn = process.env.JWT_EXPIRES_IN || '7d';

  return jwt.sign(
    {
      id: user._id.toString(),
      role: user.role,
    },
    secret,
    { expiresIn }
  );
}

module.exports = { generateToken };

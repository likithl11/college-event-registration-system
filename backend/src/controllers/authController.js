const User = require('../models/User');
const { generateToken } = require('../utils/generateToken');
const { normalizeInterests } = require('../constants/interests');

function sanitizeUser(user) {
  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    interests: user.interests || [],
    createdAt: user.createdAt,
  };
}

/**
 * POST /api/auth/signup
 * Registers a new student account with selected interests.
 */
async function signup(req, res, next) {
  try {
    const { name, email, password, interests } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        message: 'Name, email, and password are required.',
      });
    }

    if (String(password).length < 6) {
      return res.status(400).json({
        message: 'Password must be at least 6 characters long.',
      });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({
        message: 'An account with this email already exists.',
      });
    }

    const user = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      password: String(password),
      role: 'student', // Public signup always creates student accounts
      interests: normalizeInterests(interests),
    });

    const token = generateToken(user);

    return res.status(201).json({
      message: 'Account created successfully.',
      token,
      user: sanitizeUser(user),
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /api/auth/login
 * Authenticates either a student or an administrator.
 */
async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: 'Email and password are required.',
      });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).select('+password');

    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const isMatch = await user.comparePassword(String(password));
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const token = generateToken(user);

    return res.status(200).json({
      message: 'Logged in successfully.',
      token,
      user: sanitizeUser(user),
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/auth/me
 * Returns the authenticated user's profile.
 */
async function getMe(req, res) {
  return res.status(200).json({
    user: sanitizeUser(req.user),
  });
}

/**
 * PUT /api/auth/interests
 * Allows a student to update their interest tags for live recommendations.
 */
async function updateInterests(req, res, next) {
  try {
    const { interests } = req.body;
    if (!Array.isArray(interests)) {
      return res.status(400).json({ message: 'Interests must be provided as an array.' });
    }

    const updated = await User.findByIdAndUpdate(
      req.user._id,
      { $set: { interests: normalizeInterests(interests) } },
      { new: true, runValidators: true }
    );

    return res.status(200).json({
      message: 'Interests updated successfully.',
      user: sanitizeUser(updated),
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  signup,
  login,
  getMe,
  updateInterests,
};

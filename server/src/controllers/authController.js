import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { signAuthToken } from '../utils/token.js';

const DUPLICATE_EMAIL_MESSAGE = 'An account with this email already exists.';

export async function register(req, res) {
  const { name, email, password } = req.body;

  const existingUser = await User.exists({ email });
  if (existingUser) {
    throw new ApiError(409, DUPLICATE_EMAIL_MESSAGE);
  }

  let user;
  try {
    user = await User.create({ name, email, password });
  } catch (error) {
    // Handles a race where two requests register the same email at once.
    if (error?.code === 11000) {
      throw new ApiError(409, DUPLICATE_EMAIL_MESSAGE);
    }
    throw error;
  }

  const token = signAuthToken(user._id);

  res.status(201).json({
    message: 'Account created successfully.',
    data: { token, user: user.toPublicJSON() },
  });
}

export async function login(req, res) {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+password');
  const passwordMatches = user ? await user.verifyPassword(password) : false;

  // Use one message for both cases so we do not reveal which emails exist.
  if (!user || !passwordMatches) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const token = signAuthToken(user._id);

  res.json({
    message: 'Logged in successfully.',
    data: { token, user: user.toPublicJSON() },
  });
}

export function getCurrentUser(req, res) {
  res.json({ data: { user: req.user.toPublicJSON() } });
}

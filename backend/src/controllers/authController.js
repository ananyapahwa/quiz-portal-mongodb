import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { signToken } from '../utils/auth.js';
import { serializeUser } from '../utils/serializers.js';
import { ApiError } from '../utils/apiError.js';

const generateRollNo = () => `STD-${new Date().getFullYear()}-${Date.now().toString().slice(-6)}`;

export const register = async (req, res) => {
  const name = String(req.body?.name || '').trim();
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');

  if (!name || !email || !password) {
    throw new ApiError(400, 'Name, email, and password are required');
  }

  if (password.length < 6) {
    throw new ApiError(400, 'Password must be at least 6 characters long');
  }

  const existing = await User.findOne({ email });
  if (existing) {
    throw new ApiError(409, 'Email already exists');
  }

  const user = await User.create({
    name,
    email,
    passwordHash: await bcrypt.hash(password, 10),
    role: 'student',
    rollNo: generateRollNo(),
  });

  return res.status(201).json({
    token: signToken(user),
    user: serializeUser(user),
  });
};

export const login = async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');

  const user = await User.findOne({ email });
  if (!user) {
    throw new ApiError(401, 'Invalid email or password');
  }

  const matches = await bcrypt.compare(password, user.passwordHash);
  if (!matches) {
    throw new ApiError(401, 'Invalid email or password');
  }

  return res.json({
    token: signToken(user),
    user: serializeUser(user),
  });
};

export const me = async (req, res) => res.json(serializeUser(req.user));

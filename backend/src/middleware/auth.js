import { User } from '../models/User.js';
import { verifyToken } from '../utils/auth.js';
import { ApiError } from '../utils/apiError.js';

export const requireAuth = async (req, _res, next) => {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;

    if (!token) {
      throw new ApiError(401, 'Authentication required');
    }

    const payload = verifyToken(token);
    const user = await User.findById(payload.sub);

    if (!user) {
      throw new ApiError(401, 'Invalid token');
    }

    req.user = user;
    next();
  } catch (error) {
    next(error instanceof ApiError ? error : new ApiError(401, 'Invalid token'));
  }
};

export const requireRole = (role) => (req, _res, next) => {
  if (!req.user || req.user.role !== role) {
    return next(new ApiError(403, 'You are not allowed to access this resource'));
  }

  return next();
};

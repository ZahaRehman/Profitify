import { verifyToken } from '../modules/auth/auth.service.js';
import ApiError from '../errors/api-error.js';
import asyncHandler from '../utils/async-handler.js';

export const authenticate = asyncHandler(async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new ApiError(401, 'No token provided');
  }

  const token = authHeader.substring(7);
  const user = await verifyToken(token);

  req.user = user;
  next();
});

export const requireRole = (allowedRoles) => {
  return asyncHandler(async (req, res, next) => {
    if (!req.user) {
      throw new ApiError(401, 'Authentication required');
    }

    const userRole = req.user.role;
    const roles = Array.isArray(allowedRoles) ? allowedRoles : [allowedRoles];

    if (!roles.includes(userRole)) {
      throw new ApiError(403, 'Insufficient permissions');
    }

    next();
  });
};


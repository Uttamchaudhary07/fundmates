import jwt from 'jsonwebtoken';
import { ApiError } from './errorHandler.js';
import User from '../models/User.js';
import { ALL_ROLES, MEMBER_ROLE, normalizeRoleName } from '../config/roles.js';
import { getUserSystemRoleNames } from '../services/rbacService.js';

export const authenticate = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];

    if (!token) {
      throw new ApiError(401, 'No token provided');
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.userId)
      .select('_id role roles status')
      .populate('roles', 'roleName');

    if (!user) {
      throw new ApiError(401, 'User not found');
    }

    if (user.status !== 'active') {
      throw new ApiError(403, 'Account is inactive or suspended');
    }

    const elevatedRoles = await getUserSystemRoleNames(user);
    const roleNames = [MEMBER_ROLE, ...elevatedRoles];

    req.user = {
      userId: String(user._id),
      role: user.role || MEMBER_ROLE,
      roleNames,
      elevatedRoles,
      tokenRole: decoded.role || MEMBER_ROLE,
      tokenRoles: Array.isArray(decoded.roles) ? decoded.roles : roleNames
    };

    next();
  } catch (error) {
    next(error);
  }
};

export const authorize = (roles = []) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(new ApiError(401, 'Not authenticated'));
    }

    const normalizedRequiredRoles = roles
      .map((role) => normalizeRoleName(role))
      .filter((role) => role && ALL_ROLES.includes(role));

    if (normalizedRequiredRoles.length === 0) {
      return next();
    }

    const grantedRoles = Array.isArray(req.user.roleNames)
      ? req.user.roleNames
      : [MEMBER_ROLE];

    const hasAccess = normalizedRequiredRoles.some((role) => grantedRoles.includes(role));

    if (!hasAccess) {
      return next(new ApiError(403, 'Not authorized to access this resource'));
    }

    next();
  };
};

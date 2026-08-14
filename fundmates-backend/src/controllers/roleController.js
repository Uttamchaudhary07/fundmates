import User from '../models/User.js';
import { ApiError } from '../middleware/errorHandler.js';
import ActivityLog from '../models/ActivityLog.js';
import { notifyUser } from '../services/notificationService.js';
import {
  ALL_ROLES,
  SYSTEM_ROLES,
  MEMBER_ROLE,
  ROLE_PERMISSIONS,
  normalizeRoleList,
  normalizeRoleName
} from '../config/roles.js';
import {
  getAllUserRoleNames,
  getUserSystemRoleNames,
  syncUserRoles
} from '../services/rbacService.js';

const buildUserRolePayload = async (user) => {
  const elevatedRoles = await getUserSystemRoleNames(user);
  return {
    userId: user._id,
    name: user.name,
    email: user.email,
    activeStatus: user.status,
    role: user.role,
    roles: elevatedRoles,
    allRoles: [MEMBER_ROLE, ...elevatedRoles]
  };
};

export const getAvailableRoles = async (req, res, next) => {
  try {
    const roles = ALL_ROLES.map((roleName) => ({
      roleName,
      permissions: ROLE_PERMISSIONS[roleName] || []
    }));

    res.json({
      success: true,
      data: { roles }
    });
  } catch (error) {
    next(error);
  }
};

export const getUsersWithRoles = async (req, res, next) => {
  try {
    const users = await User.find({ status: { $ne: 'inactive' } })
      .select('name email role roles status')
      .populate('roles', 'roleName')
      .sort({ createdAt: -1 });

    const mappedUsers = await Promise.all(users.map((user) => buildUserRolePayload(user)));

    res.json({
      success: true,
      data: {
        users: mappedUsers,
        count: mappedUsers.length
      }
    });
  } catch (error) {
    next(error);
  }
};

export const getUserRoles = async (req, res, next) => {
  try {
    const { userId } = req.params;

    const user = await User.findById(userId)
      .select('name email role roles status')
      .populate('roles', 'roleName');

    if (!user) {
      throw new ApiError(404, 'User not found');
    }

    const payload = await buildUserRolePayload(user);

    res.json({
      success: true,
      data: { user: payload }
    });
  } catch (error) {
    next(error);
  }
};

export const updateUserRoles = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const { roles } = req.body;

    if (!Array.isArray(roles)) {
      throw new ApiError(400, 'roles must be an array');
    }

    const normalizedRoles = normalizeRoleList(roles);
    const hasInvalidRole = roles.some((role) => !SYSTEM_ROLES.includes(normalizeRoleName(role)));

    if (hasInvalidRole) {
      throw new ApiError(400, 'Only platform_admin, community_admin, and treasurer are assignable');
    }

    const user = await User.findById(userId).populate('roles', 'roleName');
    if (!user) {
      throw new ApiError(404, 'User not found');
    }

    const previousRoleNames = await getUserSystemRoleNames(user);

    await syncUserRoles(user, normalizedRoles, req.user.userId);

    const updatedUser = await User.findById(userId)
      .select('name email role roles status')
      .populate('roles', 'roleName');

    const updatedRoleNames = await getUserSystemRoleNames(updatedUser);

    const addedRoles = updatedRoleNames.filter((role) => !previousRoleNames.includes(role));
    const removedRoles = previousRoleNames.filter((role) => !updatedRoleNames.includes(role));

    if (addedRoles.length > 0) {
      await notifyUser(
        updatedUser._id,
        `New roles assigned: ${addedRoles.join(', ')}`,
        {
          title: 'Roles Assigned',
          type: 'role_assigned',
          relatedId: updatedUser._id,
          relatedModel: 'User'
        }
      );
    }

    if (removedRoles.length > 0) {
      await notifyUser(
        updatedUser._id,
        `Roles removed: ${removedRoles.join(', ')}`,
        {
          title: 'Roles Updated',
          type: 'role_removed',
          relatedId: updatedUser._id,
          relatedModel: 'User'
        }
      );
    }

    new ActivityLog({
      userId: req.user.userId,
      action: 'update_user_roles',
      entityType: 'User',
      entityId: updatedUser._id,
      details: {
        previousRoles: previousRoleNames,
        updatedRoles: updatedRoleNames
      },
      status: 'success'
    }).save().catch(() => null);

    res.json({
      success: true,
      message: 'User roles updated successfully',
      data: {
        user: await buildUserRolePayload(updatedUser)
      }
    });
  } catch (error) {
    next(error);
  }
};

export const assignRole = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const { role } = req.body;

    const normalizedRole = normalizeRoleName(role);
    if (!normalizedRole || !SYSTEM_ROLES.includes(normalizedRole)) {
      throw new ApiError(400, 'role must be platform_admin, community_admin, or treasurer');
    }

    const user = await User.findById(userId).populate('roles', 'roleName');
    if (!user) {
      throw new ApiError(404, 'User not found');
    }

    const existingRoles = await getUserSystemRoleNames(user);
    const nextRoles = [...new Set([...existingRoles, normalizedRole])];

    req.body.roles = nextRoles;
    return updateUserRoles(req, res, next);
  } catch (error) {
    next(error);
  }
};

export const removeRole = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const { role } = req.body;

    const normalizedRole = normalizeRoleName(role);
    if (!normalizedRole || !SYSTEM_ROLES.includes(normalizedRole)) {
      throw new ApiError(400, 'role must be platform_admin, community_admin, or treasurer');
    }

    const user = await User.findById(userId).populate('roles', 'roleName');
    if (!user) {
      throw new ApiError(404, 'User not found');
    }

    const existingRoles = await getUserSystemRoleNames(user);
    const nextRoles = existingRoles.filter((roleName) => roleName !== normalizedRole);

    req.body.roles = nextRoles;
    return updateUserRoles(req, res, next);
  } catch (error) {
    next(error);
  }
};

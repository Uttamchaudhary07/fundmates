import User from '../models/User.js';
import { ApiError } from '../middleware/errorHandler.js';
import { generateToken } from '../utils/jwt.js';
import ActivityLog from '../models/ActivityLog.js';
import { MEMBER_ROLE, SYSTEM_ROLES, normalizeRoleName } from '../config/roles.js';
import { getUserSystemRoleNames, syncUserRoles } from '../services/rbacService.js';

const buildAuthUserPayload = async (user) => {
  const elevatedRoles = await getUserSystemRoleNames(user);
  const serialized = user.toJSON ? user.toJSON() : user;

  return {
    ...serialized,
    role: user.role || MEMBER_ROLE,
    roles: elevatedRoles,
    allRoles: [MEMBER_ROLE, ...elevatedRoles]
  };
};

export const register = async (req, res, next) => {
  try {
    const { email, password, name, phone } = req.validatedData;

    // Check if user already exists
    const existingUser = await User.findOne({ $or: [{ email }, { phone }] });
    if (existingUser) {
      throw new ApiError(400, 'User with this email or phone already exists');
    }

    // Create new user
    const user = new User({
      email,
      password,
      name,
      phone,
      role: MEMBER_ROLE,
      roles: []
    });

    await user.save();

    const userPayload = await buildAuthUserPayload(user);

    // Generate token
    const token = generateToken(user._id, userPayload.role, userPayload.allRoles);

    // Log activity
    new ActivityLog({
      userId: user._id,
      action: 'register',
      entityType: 'User',
      entityId: user._id,
      status: 'success'
    }).save().catch(err => console.error('Activity log error:', err));

    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      data: { user: userPayload, token }
    });
  } catch (error) {
    next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.validatedData;

    // Find user with password field
    const user = await User.findOne({ email })
      .select('+password')
      .populate('roles', 'roleName');
    if (!user) {
      throw new ApiError(401, 'Invalid email or password');
    }

    // Check if user is active
    if (user.status !== 'active') {
      throw new ApiError(403, 'Account is inactive or suspended');
    }

    // Verify password
    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      throw new ApiError(401, 'Invalid email or password');
    }

    const normalizedLegacyRole = normalizeRoleName(user.role);
    if (
      (!user.roles || user.roles.length === 0) &&
      normalizedLegacyRole &&
      SYSTEM_ROLES.includes(normalizedLegacyRole)
    ) {
      await syncUserRoles(user, [normalizedLegacyRole]);
      await user.populate('roles', 'roleName');
    }

    // Update last login
    user.lastLogin = new Date();
    await user.save();

    const userPayload = await buildAuthUserPayload(user);

    // Generate token
    const token = generateToken(user._id, userPayload.role, userPayload.allRoles);

    // Log activity
    new ActivityLog({
      userId: user._id,
      action: 'login',
      entityType: 'User',
      entityId: user._id,
      status: 'success'
    }).save().catch(err => console.error('Activity log error:', err));

    res.json({
      success: true,
      message: 'Login successful',
      data: { user: userPayload, token }
    });
  } catch (error) {
    next(error);
  }
};

export const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.userId).populate('roles', 'roleName');
    if (!user) {
      throw new ApiError(404, 'User not found');
    }

    const userPayload = await buildAuthUserPayload(user);

    res.json({
      success: true,
      data: { user: userPayload }
    });
  } catch (error) {
    next(error);
  }
};

export const updateProfile = async (req, res, next) => {
  try {
    const { name, phone, preferences } = req.body;

    const user = await User.findById(req.user.userId).populate('roles', 'roleName');
    if (!user) {
      throw new ApiError(404, 'User not found');
    }

    // Update fields
    if (name) user.name = name;
    if (phone) user.phone = phone;
    if (preferences) user.preferences = { ...user.preferences, ...preferences };

    await user.save();
    const userPayload = await buildAuthUserPayload(user);

    // Log activity
    new ActivityLog({
      userId: req.user.userId,
      action: 'update_profile',
      entityType: 'User',
      entityId: user._id,
      status: 'success'
    }).save().catch(err => console.error('Activity log error:', err));

    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: { user: userPayload }
    });
  } catch (error) {
    next(error);
  }
};

export const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      throw new ApiError(400, 'Current password and new password are required');
    }

    // Find user with password
    const user = await User.findById(req.user.userId).select('+password');
    if (!user) {
      throw new ApiError(404, 'User not found');
    }

    // Verify current password
    const isPasswordValid = await user.comparePassword(currentPassword);
    if (!isPasswordValid) {
      throw new ApiError(401, 'Current password is incorrect');
    }

    // Update password
    user.password = newPassword;
    await user.save();

    // Log activity
    new ActivityLog({
      userId: req.user.userId,
      action: 'change_password',
      entityType: 'User',
      entityId: user._id,
      status: 'success'
    }).save().catch(err => console.error('Activity log error:', err));

    res.json({
      success: true,
      message: 'Password changed successfully'
    });
  } catch (error) {
    next(error);
  }
};

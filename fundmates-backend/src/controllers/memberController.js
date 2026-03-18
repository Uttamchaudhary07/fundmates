import User from '../models/User.js';
import { ApiError } from '../middleware/errorHandler.js';
import ActivityLog from '../models/ActivityLog.js';
import { MEMBER_ROLE, normalizeRoleList } from '../config/roles.js';
import { getUserSystemRoleNames, syncUserRoles } from '../services/rbacService.js';

const serializeMember = async (member) => {
  const elevatedRoles = await getUserSystemRoleNames(member);
  const payload = member.toJSON ? member.toJSON() : member;

  return {
    ...payload,
    role: member.role || MEMBER_ROLE,
    roles: elevatedRoles,
    allRoles: [MEMBER_ROLE, ...elevatedRoles]
  };
};

export const getAllMembers = async (req, res, next) => {
  try {
    const { status, role } = req.query;
    const query = {};

    if (status) query.status = status;

    const members = await User.find(query)
      .select('-password -twoFactorSecret')
      .populate('roles', 'roleName')
      .sort({ createdAt: -1 });

    const memberPayloads = await Promise.all(members.map((member) => serializeMember(member)));

    const filteredMembers = role
      ? memberPayloads.filter((member) => {
          if (role === MEMBER_ROLE) return true;
          return member.roles.includes(role);
        })
      : memberPayloads;

    res.json({
      success: true,
      data: { members: filteredMembers, count: filteredMembers.length }
    });
  } catch (error) {
    next(error);
  }
};

export const getMember = async (req, res, next) => {
  try {
    const { id } = req.params;

    const member = await User.findById(id)
      .select('-password -twoFactorSecret')
      .populate('roles', 'roleName')
      .populate('metadata.defaultGuarantors', 'name email');

    if (!member) {
      throw new ApiError(404, 'Member not found');
    }

    const memberPayload = await serializeMember(member);

    res.json({
      success: true,
      data: { member: memberPayload }
    });
  } catch (error) {
    next(error);
  }
};

export const createMember = async (req, res, next) => {
  try {
    const { email, name, phone, role, roles, password } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({ $or: [{ email }, { phone }] });
    if (existingUser) {
      throw new ApiError(400, 'User with this email or phone already exists');
    }

    // Create new member
    const member = new User({
      email,
      name,
      phone,
      password: password || 'password123', // Default password
      role: MEMBER_ROLE,
      roles: [],
      verifiedBy: req.user.userId
    });

    await member.save();

    const requestedRoles = normalizeRoleList(
      Array.isArray(roles)
        ? roles
        : role && role !== MEMBER_ROLE
          ? [role]
          : []
    );

    await syncUserRoles(member, requestedRoles, req.user.userId);

    const createdMember = await User.findById(member._id)
      .select('-password -twoFactorSecret')
      .populate('roles', 'roleName');

    const memberPayload = await serializeMember(createdMember);

    // Log activity
    new ActivityLog({
      userId: req.user.userId,
      action: 'create_member',
      entityType: 'User',
      entityId: member._id,
      status: 'success'
    }).save().catch(err => console.error('Activity log error:', err));

    res.status(201).json({
      success: true,
      message: 'Member created successfully',
      data: { member: memberPayload }
    });
  } catch (error) {
    next(error);
  }
};

export const updateMember = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, phone, email, role, roles, status, preferences } = req.body;

    const member = await User.findById(id).populate('roles', 'roleName');
    if (!member) {
      throw new ApiError(404, 'Member not found');
    }

    // Update fields
    if (name) member.name = name;
    if (phone) member.phone = phone;
    if (email) member.email = email;
    if (status) member.status = status;
    if (preferences) member.preferences = { ...member.preferences, ...preferences };

    await member.save();

    const shouldUpdateRoles = Array.isArray(roles) || typeof role === 'string';
    if (shouldUpdateRoles) {
      const requestedRoles = normalizeRoleList(
        Array.isArray(roles)
          ? roles
          : role && role !== MEMBER_ROLE
            ? [role]
            : []
      );

      await syncUserRoles(member, requestedRoles, req.user.userId);
    }

    const updatedMember = await User.findById(id)
      .select('-password -twoFactorSecret')
      .populate('roles', 'roleName')
      .populate('metadata.defaultGuarantors', 'name email');

    const memberPayload = await serializeMember(updatedMember);

    // Log activity
    new ActivityLog({
      userId: req.user.userId,
      action: 'update_member',
      entityType: 'User',
      entityId: id,
      status: 'success'
    }).save().catch(err => console.error('Activity log error:', err));

    res.json({
      success: true,
      message: 'Member updated successfully',
      data: { member: memberPayload }
    });
  } catch (error) {
    next(error);
  }
};

export const deleteMember = async (req, res, next) => {
  try {
    const { id } = req.params;

    const member = await User.findById(id);
    if (!member) {
      throw new ApiError(404, 'Member not found');
    }

    // Soft delete by setting status to inactive
    member.status = 'inactive';
    await member.save();

    // Log activity
    new ActivityLog({
      userId: req.user.userId,
      action: 'delete_member',
      entityType: 'User',
      entityId: id,
      status: 'success'
    }).save().catch(err => console.error('Activity log error:', err));

    res.json({
      success: true,
      message: 'Member deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

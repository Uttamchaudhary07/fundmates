import Role from '../models/Role.js';
import User from '../models/User.js';
import UserRole from '../models/UserRole.js';
import {
  ALL_ROLES,
  MEMBER_ROLE,
  SYSTEM_ROLES,
  ROLE_PERMISSIONS,
  normalizeRoleName,
  normalizeRoleList
} from '../config/roles.js';

const ROLE_DESCRIPTIONS = {
  member: 'Default member role for all users',
  platform_admin: 'Platform-level admin with user and community management only',
  community_admin: 'Community management role with loan review capability',
  treasurer: 'Can verify contributions and loan payments, and manage disbursement'
};

export const ensureDefaultRoles = async () => {
  try {
    const indexes = await Role.collection.indexes();
    const hasLegacySlugIndex = indexes.some((index) => index.name === 'slug_1');

    if (hasLegacySlugIndex) {
      await Role.updateMany(
        { $or: [{ slug: null }, { slug: { $exists: false } }] },
        [{ $set: { slug: '$roleName' } }]
      );
    }
  } catch (_) {
    // Best-effort legacy index compatibility.
  }

  const upserts = ALL_ROLES.map((roleName) => ({
    updateOne: {
      filter: { roleName },
      update: {
        $set: {
          roleName,
          slug: roleName,
          description: ROLE_DESCRIPTIONS[roleName] || roleName,
          permissions: ROLE_PERMISSIONS[roleName] || [],
          isSystem: true
        }
      },
      upsert: true
    }
  }));

  await Role.bulkWrite(upserts, { ordered: false });
};

export const getSystemRoleDocs = async (roleNames = []) => {
  const normalized = normalizeRoleList(roleNames);
  if (!normalized.length) return [];
  return Role.find({ roleName: { $in: normalized } });
};

export const getUserSystemRoleNames = async (user) => {
  if (!user) return [];

  let roleNames = [];

  if (Array.isArray(user.roles) && user.roles.length > 0) {
    const first = user.roles[0];

    if (first && typeof first === 'object' && first.roleName) {
      roleNames = user.roles.map((roleDoc) => normalizeRoleName(roleDoc.roleName)).filter(Boolean);
    } else {
      const roleDocs = await Role.find({ _id: { $in: user.roles } });
      roleNames = roleDocs.map((roleDoc) => normalizeRoleName(roleDoc.roleName)).filter(Boolean);
    }
  }

  const legacyRole = normalizeRoleName(user.role);
  if (legacyRole && SYSTEM_ROLES.includes(legacyRole) && !roleNames.includes(legacyRole)) {
    roleNames.push(legacyRole);
  }

  return normalizeRoleList(roleNames);
};

export const getAllUserRoleNames = async (user) => {
  const elevatedRoles = await getUserSystemRoleNames(user);
  return [MEMBER_ROLE, ...elevatedRoles];
};

export const syncUserRoles = async (user, roles = [], assignedBy = null) => {
  const normalizedRoles = normalizeRoleList(roles);
  const roleDocs = await getSystemRoleDocs(normalizedRoles);

  user.roles = roleDocs.map((roleDoc) => roleDoc._id);
  user.role = normalizedRoles[0] || MEMBER_ROLE;
  await user.save();

  await UserRole.deleteMany({ userId: user._id });

  if (roleDocs.length > 0) {
    await UserRole.insertMany(
      roleDocs.map((roleDoc) => ({
        userId: user._id,
        roleId: roleDoc._id,
        assignedBy
      }))
    );
  }

  return normalizedRoles;
};

export const getUsersBySystemRoles = async (roles = []) => {
  const normalizedRoles = normalizeRoleList(roles);
  if (!normalizedRoles.length) return [];

  const roleDocs = await Role.find({ roleName: { $in: normalizedRoles } }).select('_id');
  if (!roleDocs.length) return [];

  const roleIds = roleDocs.map((roleDoc) => roleDoc._id);

  const mappings = await UserRole.find({ roleId: { $in: roleIds } }).select('userId').lean();
  const userIds = [...new Set(mappings.map((mapping) => String(mapping.userId)))];

  if (!userIds.length) return [];

  return User.find({ _id: { $in: userIds }, status: 'active' })
    .select('_id name email role roles')
    .populate('roles', 'roleName');
};

export const userHasAnyRole = (user, requiredRoles = []) => {
  const normalizedRequired = normalizeRoleList(requiredRoles);
  if (!normalizedRequired.length) return true;

  const tokenRoles = Array.isArray(user?.roleNames) ? user.roleNames : [];
  return normalizedRequired.some((roleName) => tokenRoles.includes(roleName));
};
